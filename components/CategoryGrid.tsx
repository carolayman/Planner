import type { Category, Task } from '@/lib/types';
import { lookFor } from '@/lib/theme';
import { Art, Bar, percent } from './ui';

export default function CategoryGrid({ categories, tasks, onOpen }: { categories: Category[]; tasks: Task[]; onOpen: (id: string) => void }) {
  return <div className="grid">
    {categories.map(c => {
      const own = tasks.filter(t => t.categoryId === c.id);
      const look = lookFor(c);
      return <button type="button" key={c.id} className="tile tinted" style={{ '--tint': look.tint, '--accent': look.ink } as React.CSSProperties} onClick={() => onOpen(c.id)}>
        <Art name={look.art} className="tile-art" />
        <span className="tile-name" dir="auto">{c.name}</span>
        <span className="tile-meta">{own.filter(t => t.status === 'done').length} of {own.length} done</span>
        <Bar value={percent(own)} />
      </button>;
    })}
  </div>;
}
