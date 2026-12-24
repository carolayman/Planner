import { useState } from 'react';
import { CalendarDays, CalendarPlus, ChevronDown, ListPlus, MoreHorizontal, Pencil, Repeat, Star, Trash2 } from 'lucide-react';
import type { Task } from '@/lib/types';
import type { Planner } from '@/hooks/usePlanner';
import { prettyDate, todayKey } from '@/lib/dates';
import { CheckBox } from './ui';

type Props = { task: Task; depth?: number; planner: Planner; forceOpen: Set<string>; onEdit: (t: Task) => void; onDelete: (t: Task) => void };

export default function TaskItem({ task, depth = 0, ...rest }: Props) {
  const { planner, forceOpen, onEdit, onDelete } = rest;
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const children = planner.tasks.filter(t => t.parentId === task.id);
  const all = planner.descendants(task.id);
  const expanded = open || forceOpen.has(task.id);
  const important = task.priority === 'important';
  const done = task.status === 'done';
  const routine = planner.extras.routines[task.id];

  async function addChild(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setTitle(''); setAdding(false); setOpen(true);
    await planner.addTask(task.categoryId, title, task.id);
  }

  return <li className={'task-node' + (depth ? ' child' : '')}>
    <div className={'task' + (done ? ' done' : '') + (important ? ' important' : '')}>
      <div className="task-main">
        <CheckBox task={task} onToggle={planner.toggle} />
        <div className="task-copy">
          <span className="task-title" dir="auto">{task.title}</span>
          {task.notes && <span className="task-notes" dir="auto">{task.notes}</span>}
          {(important || routine || task.deadline || children.length > 0) && <span className="chips">
            {important && <span className="chip chip-important"><Star size={12} fill="currentColor" />Important</span>}
            {routine && <span className="chip"><Repeat size={12} />Every {routine.every}</span>}
            {task.deadline && <span className={'chip' + (!done && task.deadline < todayKey() ? ' late' : '')}><CalendarDays size={12} />{prettyDate(task.deadline)}</span>}
            {children.length > 0 && <button type="button" className="chip chip-sub" aria-expanded={expanded} onClick={() => setOpen(!expanded)}>
              {all.filter(t => t.status === 'done').length}/{all.length} subtasks<ChevronDown size={14} className={expanded ? 'flip' : ''} />
            </button>}
          </span>}
        </div>
        <button type="button" className="round ghost" aria-label={`Options for ${task.title}`} aria-expanded={menu} onClick={() => setMenu(!menu)}><MoreHorizontal size={20} /></button>
      </div>
      {menu && <div className="task-menu">
        <button type="button" onClick={() => { setAdding(true); setMenu(false); setOpen(true); }}><ListPlus size={18} />Subtask</button>
        <button type="button" onClick={() => { setMenu(false); planner.plan([task.id], task.deadline === todayKey() ? null : todayKey()); }}><CalendarPlus size={18} />{task.deadline === todayKey() ? 'Not today' : 'Today'}</button>
        <button type="button" onClick={() => { setMenu(false); onEdit(task); }}><Pencil size={18} />Edit</button>
        <button type="button" aria-pressed={important} onClick={() => { setMenu(false); planner.toggleImportant(task); }}><Star size={18} fill={important ? 'currentColor' : 'none'} />{important ? 'Unstar' : 'Important'}</button>
        <button type="button" className="danger" onClick={() => { setMenu(false); onDelete(task); }}><Trash2 size={18} />Delete</button>
      </div>}
    </div>
    {adding && <form className="add-row small" onSubmit={addChild}>
      <input autoFocus dir="auto" value={title} onChange={e => setTitle(e.target.value)} placeholder="Name the subtask" aria-label="Subtask name" />
      <button type="submit" className="pill-btn">Add</button>
      <button type="button" className="pill-btn soft" onClick={() => setAdding(false)}>Cancel</button>
    </form>}
    {expanded && children.length > 0 && <ul className="subtasks">{children.map(c => <TaskItem key={c.id} task={c} depth={depth + 1} {...rest} />)}</ul>}
  </li>;
}
