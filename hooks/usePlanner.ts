'use client';
import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { seedCategories } from '@/data/categories';
import { db } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import { syncAccount } from '@/lib/cloud-sync';
import { PREFIX, emptyExtras, flip, readExtras, type Every, type Extras } from '@/lib/extras';
import type { Category, Task } from '@/lib/types';

const uid = () => typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now() + Math.random());
const now = () => new Date().toISOString();

async function seedIfEmpty() {
  // Count inside the transaction so two quick mounts can't seed twice.
  await db.transaction('rw', db.categories, db.tasks, async () => {
    if (await db.categories.count() > 0) return;
    const cats: Category[] = []; const ts: Task[] = [];
    seedCategories.forEach((c, i) => {
      const id = uid(); cats.push({ id, name: c.name, slug: c.slug, icon: c.icon, sortOrder: i });
      c.tasks.forEach((t, j) => {
        const parentId = uid(); const created = now();
        const base = { categoryId: id, notes: '', status: 'pending' as const, priority: 'normal' as const, deadline: null, createdAt: created, updatedAt: created, syncStatus: 'local' as const };
        ts.push({ ...base, id: parentId, parentId: null, title: t.title, sortOrder: j });
        t.subtasks?.forEach((s, k) => ts.push({ ...base, id: uid(), parentId, title: s, sortOrder: k }));
      });
    });
    await db.categories.bulkAdd(cats); await db.tasks.bulkAdd(ts);
  });
}

/** Local-first data, task operations and account sync. IndexedDB is the source of truth. */
export function usePlanner() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [extras, setExtras] = useState<Extras>(emptyExtras);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [syncMessage, setSyncMessage] = useState('Not connected');

  const refresh = useCallback(async () => {
    setCategories(await db.categories.orderBy('sortOrder').toArray());
    setTasks(await db.tasks.orderBy('sortOrder').toArray());
    setExtras(readExtras(await db.meta.toArray()));
  }, []);

  const sync = useCallback(async (userId: string) => {
    if (!supabase) return;
    try { setSyncMessage('Syncing…'); await syncAccount(supabase, userId); setSyncMessage('Synced'); await refresh(); }
    catch (e) { setSyncMessage((e as { message?: string })?.message || 'Sync pending'); }
  }, [refresh]);

  const userId = user?.id;
  const changed = async () => { await refresh(); if (userId && navigator.onLine) await sync(userId); };

  useEffect(() => {
    seedIfEmpty().then(refresh).then(() => setReady(true))
      .catch(() => setLoadError('Your planner couldn’t open its storage. Close other tabs or leave Private Browsing, then reload.'));
  }, [refresh]);

  useEffect(() => {
    if (!supabase) return;
    // INITIAL_SESSION reads the stored session, so you stay signed in while offline.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId || !ready) return;
    const run = () => { sync(userId); };
    run(); window.addEventListener('online', run);
    return () => window.removeEventListener('online', run);
  }, [userId, ready, sync]);

  async function addTask(categoryId: string, title: string, parentId: string | null = null, deadline: string | null = null) {
    if (!title.trim()) return;
    const id = uid();
    const created = now();
    const siblings = tasks.filter(t => t.categoryId === categoryId && t.parentId === parentId).length;
    await db.tasks.add({ id, categoryId, parentId, title: title.trim(), notes: '', status: 'pending', priority: 'normal', deadline, sortOrder: siblings, createdAt: created, updatedAt: created, syncStatus: 'local' });
    await changed();
    return id;
  }
  async function update(id: string, patch: Partial<Task>) {
    await db.tasks.update(id, { ...patch, updatedAt: now(), syncStatus: 'pending' });
    await changed();
  }
  /** Give several tasks a day (or none) in one go, syncing once. */
  async function plan(ids: string[], deadline: string | null) {
    await db.transaction('rw', db.tasks, async () => {
      for (const id of ids) await db.tasks.update(id, { deadline, updatedAt: now(), syncStatus: 'pending' });
    });
    await changed();
  }
  /** Read the stored value, change it, save it. Extras are local, so nothing is synced. */
  async function saveExtra<K extends keyof Extras>(name: K, change: (value: Extras[K]) => Extras[K]) {
    await db.transaction('rw', db.meta, async () => {
      const row = await db.meta.get(PREFIX + name);
      const current = readExtras(row ? [row] : [])[name];
      await db.meta.put({ key: PREFIX + name, value: JSON.stringify(change(current)) });
    });
    setExtras(readExtras(await db.meta.toArray()));
  }
  /** `every: null` stops a task repeating. A repeating task has no single deadline. */
  async function setRepeat(id: string, every: Every | null, from: string) {
    await saveExtra('routines', all => {
      const next = { ...all };
      if (every) next[id] = { every, from, done: all[id]?.done ?? [] }; else delete next[id];
      return next;
    });
  }
  const tickRoutine = (id: string, day: string) => saveExtra('routines', all => all[id] ? { ...all, [id]: { ...all[id], done: flip(all[id].done, day) } } : all);
  const toggle = (t: Task) => update(t.id, { status: t.status === 'done' ? 'pending' : 'done' });
  const toggleImportant = (t: Task) => update(t.id, { priority: t.priority === 'important' ? 'normal' : 'important' });

  const descendants = (id: string): Task[] => tasks.filter(t => t.parentId === id).flatMap(t => [t, ...descendants(t.id)]);

  async function removeTask(task: Task) {
    const ids = [task.id, ...descendants(task.id).map(t => t.id)];
    await db.transaction('rw', db.tasks, db.tombstones, async () => {
      await db.tombstones.bulkPut(ids.map(id => ({ id, table: 'tasks' as const, deletedAt: now() })));
      await db.tasks.bulkDelete(ids);
    });
    await changed();
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut(); setUser(null); setSyncMessage('Not connected');
  }

  return { categories, tasks, ready, loadError, user, syncMessage, extras, saveExtra, setRepeat, tickRoutine, reload: refresh, addTask, plan, update, toggle, toggleImportant, removeTask, descendants, signOut, syncNow: () => userId ? sync(userId) : Promise.resolve() };
}
export type Planner = ReturnType<typeof usePlanner>;
