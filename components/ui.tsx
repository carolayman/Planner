/* Small shared pieces. Art is local, pre-sized webp, so next/image isn't needed (and would not work offline). */
/* eslint-disable @next/next/no-img-element */
import { Check } from 'lucide-react';
import { art } from '@/lib/theme';
import type { Task } from '@/lib/types';

export function Art({ name, className = '', size = 300 }: { name: string; className?: string; size?: number }) {
  return <img src={art(name)} alt="" aria-hidden width={size} height={size} className={'art ' + className} draggable={false} />;
}

export function CheckBox({ task, onToggle }: { task: Task; onToggle: (t: Task) => void }) {
  const done = task.status === 'done';
  return <button type="button" role="checkbox" aria-checked={done} aria-label={`Mark “${task.title}” as ${done ? 'not done' : 'done'}`} className={'checkbox' + (done ? ' on' : '')} onClick={() => onToggle(task)}>
    <span><Check size={16} strokeWidth={3.5} /></span>
  </button>;
}

export function Bar({ value }: { value: number }) {
  return <span className="bar" aria-hidden><i style={{ width: `${value}%` }} /></span>;
}

export const percent = (tasks: Task[]) => tasks.length ? Math.round(tasks.filter(t => t.status === 'done').length / tasks.length * 100) : 0;
