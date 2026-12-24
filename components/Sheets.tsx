import { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';
import { addDays, todayKey } from '@/lib/dates';
import type { Every } from '@/lib/extras';
import type { Task } from '@/lib/types';
import type { Planner } from '@/hooks/usePlanner';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  return <div className="backdrop" onClick={onClose}>
    <section className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
      <header><h2>{title}</h2><button type="button" className="round ghost" onClick={onClose} aria-label="Close"><X size={20} /></button></header>
      {children}
    </section>
  </div>;
}

export function EditSheet({ task, planner, onClose }: { task: Task; planner: Planner; onClose: () => void }) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes || '');
  const [deadline, setDeadline] = useState(planner.extras.routines[task.id]?.from || task.deadline || '');
  const [important, setImportant] = useState(task.priority === 'important');
  const routine = planner.extras.routines[task.id];
  const [every, setEvery] = useState<Every | ''>(routine?.every ?? '');
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onClose();
    await planner.setRepeat(task.id, every || null, deadline || todayKey());
    await planner.update(task.id, { title: title.trim(), notes, deadline: every ? null : deadline || null, priority: important ? 'important' : 'normal' });
  }
  return <Sheet title="Edit task" onClose={onClose}>
    <form onSubmit={save}>
      <label>Task<input dir="auto" value={title} onChange={e => setTitle(e.target.value)} required /></label>
      <label>Notes<textarea dir="auto" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any little detail" /></label>
      <label>Repeat<select value={every} onChange={e => setEvery(e.target.value as Every | '')}><option value="">Doesn’t repeat</option><option value="day">Every day</option><option value="week">Every week</option><option value="month">Every month</option></select></label>
      <label>{every ? 'Starting' : 'Date'}<input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} /></label>
      <div className="quick-days">
        <button type="button" className="filter-star" aria-pressed={deadline === todayKey()} onClick={() => setDeadline(todayKey())}>Today</button>
        <button type="button" className="filter-star" aria-pressed={deadline === addDays(todayKey(), 1)} onClick={() => setDeadline(addDays(todayKey(), 1))}>Tomorrow</button>
      </div>
      {deadline && <button type="button" className="link" onClick={() => setDeadline('')}>Remove date</button>}
      <button type="button" className="filter-star" aria-pressed={important} onClick={() => setImportant(!important)}><Star size={16} fill={important ? 'currentColor' : 'none'} />Important</button>
      <button type="submit" className="pill-btn big">Save changes</button>
    </form>
  </Sheet>;
}

export function DeleteSheet({ task, planner, onClose }: { task: Task; planner: Planner; onClose: () => void }) {
  const count = planner.descendants(task.id).length;
  return <Sheet title="Delete this task?" onClose={onClose}>
    <p><bdi><strong>{task.title}</strong></bdi>{count > 0 && ` and its ${count} ${count === 1 ? 'subtask' : 'subtasks'}`} will be removed for good.</p>
    <div className="row">
      <button type="button" className="pill-btn soft" onClick={onClose}>Keep it</button>
      <button type="button" className="pill-btn danger" onClick={() => { onClose(); planner.removeTask(task); }}>Delete</button>
    </div>
  </Sheet>;
}
