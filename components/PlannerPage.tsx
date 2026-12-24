import { useCallback, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, ListPlus, Plus, Repeat, Search, Star, X } from 'lucide-react';
import { occursOn, type Every } from '@/lib/extras';
import { Habits, DayNotes } from './DayExtras';
import type { Category, Task } from '@/lib/types';
import type { Planner } from '@/hooks/usePlanner';
import { addDays, addMonths, format, monthGrid, todayKey, weekOf } from '@/lib/dates';
import { Bar, CheckBox } from './ui';
import { Sheet } from './Sheets';

type Props = { planner: Planner; categories: Category[]; tasks: Task[]; openCategory: (id: string) => void };
type Mode = 'day' | 'week' | 'month';

export default function PlannerPage({ planner, categories, tasks, openCategory }: Props) {
  const today = todayKey();
  const [mode, setMode] = useState<Mode>('day');
  const [day, setDay] = useState(today);
  const [picking, setPicking] = useState(false);
  const closePicker = useCallback(() => setPicking(false), []);

  const { routines, top3 } = planner.extras;
  // A repeating task shows on every matching day and is ticked per day.
  const repeating = (t: Task) => !!routines[t.id];
  const doneOn = (t: Task, key: string) => repeating(t) ? routines[t.id].done.includes(key) : t.status === 'done';
  const on = (key: string) => tasks.filter(t => repeating(t) ? t.status === 'pending' && occursOn(routines[t.id], key) : t.deadline === key)
    .sort((a, b) => Number(doneOn(a, key)) - Number(doneOn(b, key)));
  const list = on(day);
  const leftOver = day === today ? tasks.filter(t => !repeating(t) && t.status === 'pending' && t.deadline && t.deadline < today) : [];
  const top = (top3[day] ?? []).map(id => tasks.find(t => t.id === id)).filter((t): t is Task => !!t);
  const toggleTop = (id: string) => planner.saveExtra('top3', all => {
    const now = (all[day] ?? []).filter(x => tasks.some(t => t.id === x));
    return { ...all, [day]: now.includes(id) ? now.filter(x => x !== id) : [...now, id].slice(0, 3) };
  });
  const week = weekOf(day);
  const shown = mode === 'month' ? monthGrid(day) : week;

  const step = (n: number) => setDay(mode === 'month' ? addMonths(day, n) : addDays(day, mode === 'week' ? 7 * n : n));
  const title = mode === 'month' ? format(day, { month: 'long', year: 'numeric' })
    : mode === 'week' ? `${format(week[0], { day: 'numeric', month: 'short' })} to ${format(week[6], { day: 'numeric', month: 'short' })}`
    : day === today ? 'Today' : day === addDays(today, 1) ? 'Tomorrow' : format(day, { weekday: 'long', day: 'numeric', month: 'short' });

  const row = (t: Task, { key = day, actions = true } = {}) => {
    const category = categories.find(c => c.id === t.categoryId);
    const starred = top.some(x => x.id === t.id);
    return <li key={t.id} className="mini-row">
      <CheckBox task={{ ...t, status: doneOn(t, key) ? 'done' : 'pending' }} onToggle={() => repeating(t) ? planner.tickRoutine(t.id, key) : planner.toggle(t)} />
      <button type="button" className="mini-copy" onClick={() => openCategory(t.categoryId)}>
        <span dir="auto">{t.title}</span>
        <small><bdi>{category?.name}</bdi>{repeating(t) && <em><Repeat size={11} /> every {routines[t.id].every}</em>}</small>
      </button>
      {actions && <button type="button" className={'round ghost' + (starred ? ' starred' : '')} aria-pressed={starred} disabled={!starred && top.length >= 3} aria-label={`Top 3: ${t.title}`} onClick={() => toggleTop(t.id)}><Star size={17} fill={starred ? 'currentColor' : 'none'} /></button>}
      {actions && !repeating(t) && <button type="button" className="round ghost" aria-label={`Remove “${t.title}” from this day`} onClick={() => planner.plan([t.id], null)}><X size={17} /></button>}
    </li>;
  };

  const dayButton = (key: string) => {
    const count = on(key).length;
    return <button type="button" key={key} aria-pressed={key === day} aria-label={`${format(key, { weekday: 'long', day: 'numeric', month: 'long' })}, ${count} tasks`}
      className={'day' + (key === today ? ' is-today' : '') + (mode === 'month' && key.slice(0, 7) !== day.slice(0, 7) ? ' other' : '')} onClick={() => setDay(key)}>
      {mode !== 'month' && <span>{format(key, { weekday: 'short' })}</span>}
      <strong>{Number(key.slice(8))}</strong>
      <i className={count ? 'has' : ''} />
    </button>;
  };

  const dayCard = <section className="card day-card">
    <h2>{day === today ? 'My to-do list' : format(day, { weekday: 'long', day: 'numeric', month: 'short' })}<small>{list.filter(t => doneOn(t, day)).length} of {list.length} done</small></h2>
    <Bar value={list.length ? Math.round(list.filter(t => doneOn(t, day)).length / list.length * 100) : 0} />
    {leftOver.length > 0 && <div className="left-over">
      <p><strong>Left from before ({leftOver.length})</strong><button type="button" className="pill-btn" onClick={() => planner.plan(leftOver.map(t => t.id), today)}>Move all to today</button></p>
      <ul>{leftOver.map(t => row(t))}</ul>
    </div>}
    {list.length ? <ul>{list.map(t => row(t))}</ul> : <p className="hint">Nothing planned for this day yet.</p>}
    <QuickAdd planner={planner} categories={categories} day={day} />
    <button type="button" className="pill-btn big soft" onClick={() => setPicking(true)}><ListPlus size={18} />Choose from my tasks</button>
  </section>;

  const topCard = <section className="card top3">
    <h2>Top 3</h2>
    {top.length ? <ol>{top.map((t, i) => <li key={t.id} className={doneOn(t, day) ? 'done' : ''}><b>{i + 1}</b><span dir="auto">{t.title}</span></li>)}</ol>
      : <p className="hint">Tap the star beside a to-do to make it one of your three.</p>}
  </section>;

  return <div className="planner-page">
    <h1 className="page-title">My planner</h1>
    <div className="segmented">
      {(['day', 'week', 'month'] as const).map(m => <button type="button" key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m[0].toUpperCase() + m.slice(1)}</button>)}
    </div>
    <div className="period">
      <button type="button" className="round" aria-label={`Previous ${mode}`} onClick={() => step(-1)}><ChevronLeft size={20} /></button>
      <h2>{title}</h2>
      <button type="button" className="round" aria-label={`Next ${mode}`} onClick={() => step(1)}><ChevronRight size={20} /></button>
    </div>
    {day !== today && <button type="button" className="link" onClick={() => setDay(today)}>Back to today</button>}

    {mode === 'month' && <div className="weekdays" aria-hidden>{week.map(k => <span key={k}>{format(k, { weekday: 'short' })}</span>)}</div>}
    {mode !== 'week' && <div className={'days' + (mode === 'month' ? ' month' : '')}>{shown.map(dayButton)}</div>}

    {mode === 'week' ? week.map(key => <section key={key} className={'card week-day' + (key === today ? ' is-today' : '')}>
      <header>
        <h3>{format(key, { weekday: 'long', day: 'numeric' })}{key === today && ', today'}</h3>
        <button type="button" className="round ghost" aria-label={`Plan ${format(key, { weekday: 'long', day: 'numeric', month: 'long' })}`} onClick={() => { setDay(key); setMode('day'); }}><CalendarPlus size={19} /></button>
      </header>
      {on(key).length ? <ul>{on(key).map(t => row(t, { key, actions: false }))}</ul> : <p className="hint">Free</p>}
    </section>) : null}
    {mode === 'day' && <>{topCard}{dayCard}<Habits planner={planner} day={day} /><DayNotes planner={planner} day={day} /></>}
    {mode === 'month' && dayCard}

    {picking && <Picker planner={planner} categories={categories} tasks={tasks} day={day} onClose={closePicker} />}
  </div>;
}

function QuickAdd({ planner, categories, day }: { planner: Planner; categories: Category[]; day: string }) {
  const [title, setTitle] = useState('');
  const [chosen, setChosen] = useState('');
  const [every, setEvery] = useState<Every | ''>('');
  const fallback = categories.find(c => c.slug === 'untasked') ?? categories[0];
  const categoryId = categories.some(c => c.id === chosen) ? chosen : fallback?.id ?? '';
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !categoryId) return;
    setTitle('');
    const id = await planner.addTask(categoryId, title, null, every ? null : day);
    if (id && every) await planner.setRepeat(id, every, day);
    setEvery('');
  }
  return <form className="quick-add" onSubmit={add}>
    <div className="add-row">
      <input dir="auto" value={title} onChange={e => setTitle(e.target.value)} placeholder="Write a new to-do" aria-label="New to-do" enterKeyHint="done" />
      <button type="submit" className="round solid" aria-label="Add to-do"><Plus size={22} strokeWidth={3} /></button>
    </div>
    <select value={categoryId} onChange={e => setChosen(e.target.value)} aria-label="Category for the new to-do">
      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
    <select value={every} onChange={e => setEvery(e.target.value as Every | '')} aria-label="Repeat">
      <option value="">Just this day</option><option value="day">Every day</option><option value="week">Every week</option><option value="month">Every month</option>
    </select>
  </form>;
}

function Picker({ planner, categories, tasks, day, onClose }: { planner: Planner; categories: Category[]; tasks: Task[]; day: string; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const options = tasks.filter(t => t.status === 'pending' && t.deadline !== day && !planner.extras.routines[t.id] && t.title.toLowerCase().includes(q));
  return <Sheet title={`Add to ${format(day, { weekday: 'long', day: 'numeric', month: 'short' })}`} onClose={onClose}>
    <label className="search"><Search size={18} /><input type="search" dir="auto" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search my tasks" /></label>
    {options.length ? <ul className="pick-list">{options.map(t => <li key={t.id}>
      <button type="button" onClick={() => planner.plan([t.id], day)}>
        <span><bdi>{t.title}</bdi><small><bdi>{categories.find(c => c.id === t.categoryId)?.name}</bdi>{t.deadline && `, now on ${format(t.deadline, { day: 'numeric', month: 'short' })}`}</small></span>
        <Plus size={18} />
      </button>
    </li>)}</ul> : <p className="empty">No task to add.</p>}
    <button type="button" className="pill-btn big" style={{ marginTop: 12 }} onClick={onClose}>Done</button>
  </Sheet>;
}
