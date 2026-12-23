import { ChevronRight, Star } from 'lucide-react';
import type { Category, Task } from '@/lib/types';
import type { Planner } from '@/hooks/usePlanner';
import { daysUntil2027, prettyDate, todayKey } from '@/lib/dates';
import { lookFor } from '@/lib/theme';
import { Art, CheckBox, percent } from './ui';
import CategoryGrid from './CategoryGrid';

const notes = [
  'One little thing at a time is still moving.',
  'You don’t have to do it all today.',
  'Small steps count. So does resting.',
  'Start with the tiny one. It gets easier.',
  'There is still time, lovely.',
  'Be as gentle with yourself as with your friends.',
  'Done softly is still done.',
];

type Props = { planner: Planner; categories: Category[]; tasks: Task[]; openCategory: (id: string) => void; showImportant: () => void };

export default function Home({ planner, categories, tasks, openCategory, showImportant }: Props) {
  const date = new Date();
  const hour = date.getHours();
  const greeting = hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 18 ? 'Good afternoon' : 'Good evening';
  const note = notes[Math.floor(date.getTime() / 86400000) % notes.length];
  const days = daysUntil2027(date);
  const today = todayKey(date);
  const done = tasks.filter(t => t.status === 'done').length;
  const progress = percent(tasks);
  const pending = tasks.filter(t => t.status === 'pending');
  const important = pending.filter(t => t.priority === 'important');
  const dated = pending.filter(t => t.deadline).sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const due = dated.filter(t => t.deadline! <= today);
  const focus = (due.length ? due : dated).slice(0, 4);

  const row = (t: Task) => {
    const cat = categories.find(c => c.id === t.categoryId);
    if (!cat) return null;
    const parent = t.parentId ? tasks.find(p => p.id === t.parentId) : null;
    return <li key={t.id} className="mini-row">
      <CheckBox task={t} onToggle={planner.toggle} />
      <button type="button" className="mini-copy" onClick={() => openCategory(cat.id)}>
        <span dir="auto">{t.title}</span>
        <small><bdi>{parent ? parent.title : cat.name}</bdi>{t.deadline && <em className={t.deadline < today ? 'late' : ''}>{t.deadline < today ? `Overdue, ${prettyDate(t.deadline)}` : prettyDate(t.deadline)}</em>}</small>
      </button>
      <Art name={lookFor(cat).art} className="mini-art" />
    </li>;
  };

  return <div className="home">
    <section className="hero card">
      <div className="hero-scene">
        <Art name="hero" className="hero-art" size={1200} />
        <div className="calendar" aria-label={days ? `${days} days until 2027` : '2027 is here'}>
          <span className="rings" aria-hidden><i /><i /></span>
          {days ? <><strong>{days}</strong><span>{days === 1 ? 'day' : 'days'} to 2027</span></> : <><strong>2027</strong><span>is here ♡</span></>}
        </div>
      </div>
      <div className="hero-copy">
        <h1>{greeting}, Carol&nbsp;♡</h1>
        <p>{note}</p>
      </div>
    </section>

    <section className="progress card" aria-label="Overall progress">
      <div className="donut" style={{ '--p': progress } as React.CSSProperties}><span><strong>{progress}%</strong></span></div>
      <div>
        <h2>Your progress</h2>
        <ul className="stats">
          <li className="s-rose"><strong>{done}</strong>done</li>
          <li className="s-lav"><strong>{pending.length}</strong>to go</li>
          <li className="s-butter"><strong>{important.length}</strong>important</li>
        </ul>
      </div>
    </section>

    <div className="duo">
      <section className="card focus">
        <header><h2>{due.length || !focus.length ? 'Today’s focus' : 'Coming up next'}</h2><Art name="flower" className="corner" /></header>
        {focus.length ? <ul>{focus.map(row)}</ul> : <p className="hint">Nothing is dated yet. Edit any task and give it a date, and it will wait for you here.</p>}
      </section>
      <section className="card priority">
        <header><h2><Star size={18} fill="currentColor" /> Important</h2><Art name="bow" className="corner" /></header>
        {important.length ? <ul>{important.slice(0, 4).map(row)}</ul> : <p className="hint">Tap the star on a task and it will shine here.</p>}
        {important.length > 4 && <button type="button" className="link" onClick={showImportant}>See all {important.length}<ChevronRight size={16} /></button>}
      </section>
    </div>

    <section className="section">
      <h2>Your little worlds</h2>
      <CategoryGrid categories={categories} tasks={tasks} onOpen={openCategory} />
    </section>

    <section className="banner">
      <Art name="star" className="banner-star" size={360} />
      <p><strong>You’re doing lovely.</strong><span>{done ? `${done} little ${done === 1 ? 'thing' : 'things'} ticked off so far.` : 'Your first tick is waiting.'}</span></p>
    </section>
  </div>;
}
