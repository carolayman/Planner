import { useState } from 'react';
import { Search } from 'lucide-react';
import type { Category, Task } from '@/lib/types';
import type { Planner } from '@/hooks/usePlanner';
import { Art, CheckBox } from './ui';
import CategoryGrid from './CategoryGrid';

type Props = { planner: Planner; categories: Category[]; tasks: Task[]; openCategory: (id: string) => void };

function Results({ items, planner, categories, openCategory }: Omit<Props, 'tasks'> & { items: Task[] }) {
  return <ul className="task-list">{items.map(t => {
    const cat = categories.find(c => c.id === t.categoryId)!;
    return <li key={t.id} className={'task' + (t.status === 'done' ? ' done' : '') + (t.priority === 'important' ? ' important' : '')}>
      <div className="task-main">
        <CheckBox task={t} onToggle={planner.toggle} />
        <button type="button" className="mini-copy" onClick={() => openCategory(cat.id)}>
          <span className="task-title" dir="auto">{t.title}</span>
          <small><bdi>{cat.name}</bdi></small>
        </button>
      </div>
    </li>;
  })}</ul>;
}

export function Categories(props: Props) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = q ? props.tasks.filter(t => t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q)) : [];
  return <div>
    <h1 className="page-title">Categories</h1>
    <label className="search"><Search size={18} /><input type="search" dir="auto" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search every task" /></label>
    {!q ? <CategoryGrid categories={props.categories} tasks={props.tasks} onOpen={props.openCategory} />
      : found.length ? <Results {...props} items={found} /> : <p className="empty">No task matches “{query}”.</p>}
  </div>;
}

export function Important(props: Props) {
  const items = props.tasks.filter(t => t.priority === 'important').sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done'));
  return <div>
    <h1 className="page-title">Important</h1>
    {items.length ? <Results {...props} items={items} /> : <div className="empty"><Art name="heart" /><p>No starred tasks yet. Open a task’s options and tap Important.</p></div>}
  </div>;
}
