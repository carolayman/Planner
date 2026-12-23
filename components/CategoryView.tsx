import { useState } from 'react';
import { ArrowLeft, Plus, Search, Star } from 'lucide-react';
import type { Category, Task, TaskStatus } from '@/lib/types';
import type { Planner } from '@/hooks/usePlanner';
import { lookFor } from '@/lib/theme';
import { Art, Bar, percent } from './ui';
import TaskItem from './TaskItem';

type Props = { category: Category; planner: Planner; onBack: () => void; onEdit: (t: Task) => void; onDelete: (t: Task) => void };

export default function CategoryView({ category, planner, onBack, onEdit, onDelete }: Props) {
  const [tab, setTab] = useState<TaskStatus>('pending');
  const [onlyImportant, setOnlyImportant] = useState(false);
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const look = lookFor(category);
  const own = planner.tasks.filter(t => t.categoryId === category.id);
  const roots = own.filter(t => t.parentId === null);
  const q = query.trim().toLowerCase();
  const matches = (t: Task) => (!onlyImportant || t.priority === 'important') && (!q || t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q));
  const filtering = onlyImportant || q !== '';
  const visible = roots.filter(t => t.status === tab && (matches(t) || planner.descendants(t.id).some(matches)));
  // While filtering, open the parents that hide a match.
  const forceOpen = new Set(filtering ? own.filter(t => planner.descendants(t.id).some(matches)).map(t => t.id) : []);
  const count = (s: TaskStatus) => roots.filter(t => t.status === s).length;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setTitle(''); setTab('pending'); setOnlyImportant(false); setQuery('');
    await planner.addTask(category.id, title);
  }

  return <div className="category-view tinted" style={{ '--tint': look.tint, '--accent': look.ink } as React.CSSProperties}>
    <header className="category-head">
      <button type="button" className="round" onClick={onBack} aria-label="Back"><ArrowLeft size={20} /></button>
      <div>
        <h1 dir="auto">{category.name}</h1>
        <p>{own.filter(t => t.status === 'done').length} of {own.length} done</p>
        <Bar value={percent(own)} />
      </div>
      <Art name={look.art} className="head-art" />
    </header>

    <form className="add-row" onSubmit={add}>
      <input dir="auto" value={title} onChange={e => setTitle(e.target.value)} placeholder="Add a little task" aria-label="New task" enterKeyHint="done" />
      <button type="submit" className="round solid" aria-label="Add task"><Plus size={22} strokeWidth={3} /></button>
    </form>

    <label className="search"><Search size={18} /><input type="search" dir="auto" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a task here" /></label>

    <div className="filters">
      <div className="segmented">
        <button type="button" aria-pressed={tab === 'pending'} onClick={() => setTab('pending')}>To do {count('pending')}</button>
        <button type="button" aria-pressed={tab === 'done'} onClick={() => setTab('done')}>Done {count('done')}</button>
      </div>
      <button type="button" className="filter-star" aria-pressed={onlyImportant} onClick={() => setOnlyImportant(!onlyImportant)}><Star size={16} fill={onlyImportant ? 'currentColor' : 'none'} />Important</button>
    </div>

    {visible.length ? <ul className="task-list">{visible.map(t => <TaskItem key={t.id} task={t} planner={planner} forceOpen={forceOpen} onEdit={onEdit} onDelete={onDelete} />)}</ul>
      : <div className="empty"><Art name="star" size={360} /><p>{filtering ? 'No task matches. Try another word or turn off Important.' : tab === 'done' ? 'Ticked tasks will collect here.' : 'All clear here. Add a little task above.'}</p></div>}
  </div>;
}
