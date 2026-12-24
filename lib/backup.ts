import { db } from './db';
import { PREFIX } from './extras';
import type { Category, Task } from './types';

type Backup = { app: 'we-still-have-time'; version: 1; savedAt: string; categories: Category[]; tasks: Task[]; extras: { key: string; value: string }[] };

export async function makeBackup(): Promise<Backup> {
  return {
    app: 'we-still-have-time', version: 1, savedAt: new Date().toISOString(),
    categories: await db.categories.toArray(), tasks: await db.tasks.toArray(),
    extras: (await db.meta.toArray()).filter(r => r.key.startsWith(PREFIX)),
  };
}

export function parseBackup(text: string): Backup {
  let data: Backup;
  try { data = JSON.parse(text); } catch { throw new Error('That file isn’t a planner backup.'); }
  const ok = data?.app === 'we-still-have-time' && data.version === 1 && Array.isArray(data.categories) && data.categories.length > 0
    && Array.isArray(data.tasks) && Array.isArray(data.extras)
    && data.categories.every(c => c.id && c.name) && data.tasks.every(t => t.id && t.categoryId && typeof t.title === 'string');
  if (!ok) throw new Error('That file isn’t a planner backup.');
  return data;
}

/** Replaces everything on this device with the backup, all or nothing. */
export async function restoreBackup(data: Backup) {
  await db.transaction('rw', db.categories, db.tasks, db.tombstones, db.meta, async () => {
    await db.categories.clear(); await db.tasks.clear(); await db.tombstones.clear();
    await db.meta.where('key').startsWith(PREFIX).delete();
    await db.categories.bulkPut(data.categories);
    await db.tasks.bulkPut(data.tasks);
    await db.meta.bulkPut(data.extras.filter(r => r.key.startsWith(PREFIX)));
  });
}
