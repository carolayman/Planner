import { useState } from 'react';
import { ChevronDown, ChevronRight, Search, Star } from 'lucide-react';
import type { Category, Task, TaskStatus } from '@/lib/types';
import type { Planner } from '@/hooks/usePlanner';
import { filterTasks } from '@/lib/filter';
import { lookFor } from '@/lib/theme';
import { Art } from './ui';
import TaskItem from './TaskItem';

type Props = { planner: Planner; categories: Category[]; tasks: Task[]; openCategory: (id: string) => void; onEdit: (t: Task) => void; onDelete: (t: Task) => void };

export default function AllTasks({ planner, categories, tasks, openCategory, onEdit, onDelete }: Props) {
  const [tab, setTab] = useState<TaskStatus>('pending');
  const [onlyImportant, setOnlyImportant] = useState(false);
  const [query, setQuery] = useState('');
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const groups = categories
    .map(category => ({ category, ...filterTasks(tasks.filter(t => t.categoryId === category.id), planner.descendants, { tab, onlyImportant, query }) }))
    .filter(g => g.visible.length > 0);
  const count = (s: TaskStatus) => tasks.filter(t => t.parentId === null && t.status === s).length;
  const toggleGroup = (id: string) => setClosed(old => { const next = new Set(old); if (!next.delete(id)) next.add(id); return next; });

  return <div>
    <h1 className="page-title">All tasks</h1>
    <label className="search"><Search size={18} /><input type="search" dir="auto" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search every task" /></label>
    <div className="filters">
      <div className="segmented">
        <button type="button" aria-pressed={tab === 'pending'} onClick={() => setTab('pending')}>To do {count('pending')}</button>
        <button type="button" aria-pressed={tab === 'done'} onClick={() => setTab('done')}>Done {count('done')}</button>
      </div>
      <button type="button" className="filter-star" aria-pressed={onlyImportant} onClick={() => setOnlyImportant(!onlyImportant)}><Star size={16} fill={onlyImportant ? 'currentColor' : 'none'} />Important</button>
    </div>

    {groups.length ? <div className="groups">{groups.map(({ category, visible, forceOpen, filtering }) => {
      const look = lookFor(category);
      // A search or filter always shows its matches, even in a folded group.
      const open = filtering || !closed.has(category.id);
      return <section key={category.id} className="group tinted" style={{ '--tint': look.tint, '--accent': look.ink } as React.CSSProperties}>
        <header className="group-head">
          <Art name={look.art} />
          <button type="button" className="group-name" onClick={() => openCategory(category.id)}>
            <strong><bdi>{category.name}</bdi> <ChevronRight size={15} style={{ display: 'inline' }} /></strong>
            <small>{visible.length} {visible.length === 1 ? 'task' : 'tasks'}</small>
          </button>
          <button type="button" className="round ghost" aria-expanded={open} disabled={filtering} aria-label={`${open ? 'Fold' : 'Show'} ${category.name}`} onClick={() => toggleGroup(category.id)}><ChevronDown size={20} className={open ? 'flip' : ''} /></button>
        </header>
        {open && <ul className="task-list">{visible.map(t => <TaskItem key={t.id} task={t} planner={planner} forceOpen={forceOpen} onEdit={onEdit} onDelete={onDelete} />)}</ul>}
      </section>;
    })}</div>
      : <div className="empty"><Art name="star" size={360} /><p>{query || onlyImportant ? 'No task matches. Try another word or turn off Important.' : tab === 'done' ? 'Ticked tasks will collect here.' : 'Every task is done. Lovely.'}</p></div>}
  </div>;
}
