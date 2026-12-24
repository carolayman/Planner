import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Planner } from '@/hooks/usePlanner';
import { addDays, format, todayKey, weekOf } from '@/lib/dates';
import { flip, type Habit } from '@/lib/extras';
import { CheckBox } from './ui';
import type { Task } from '@/lib/types';

/** Days in a row up to today. Today not being ticked yet doesn't break the streak. */
export function streak(done: string[], today = todayKey()) {
  let day = done.includes(today) ? today : addDays(today, -1);
  let n = 0;
  while (done.includes(day)) { n++; day = addDays(day, -1); }
  return n;
}

export function Habits({ planner, day }: { planner: Planner; day: string }) {
  const [name, setName] = useState('');
  const habits = planner.extras.habits;
  const future = day > todayKey();
  const change = (fn: (list: Habit[]) => Habit[]) => planner.saveExtra('habits', fn);
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    setName('');
    await change(list => [...list, { id: crypto.randomUUID?.() ?? String(Date.now()), name: value, done: [] }]);
  }
  return <section className="card habits">
    <h2>My habits</h2>
    {habits.length ? <ul>{habits.map(h => <li key={h.id} className="habit">
      <div className="habit-head">
        {future ? <span style={{ width: 12 }} /> : <CheckBox task={{ title: h.name, status: h.done.includes(day) ? 'done' : 'pending' } as Task} onToggle={() => change(list => list.map(x => x.id === h.id ? { ...x, done: flip(x.done, day) } : x))} />}
        <span><bdi>{h.name}</bdi><small>{streak(h.done) ? `${streak(h.done)} day streak` : 'Start a streak today'}</small></span>
        <button type="button" className="round ghost" aria-label={`Delete habit ${h.name}`} onClick={() => { if (window.confirm(`Delete “${h.name}” and its history?`)) change(list => list.filter(x => x.id !== h.id)); }}><Trash2 size={17} /></button>
      </div>
      <div className="habit-week" aria-label={`${weekOf(day).filter(k => h.done.includes(k)).length} of 7 days this week`}>
        {weekOf(day).map(k => <span key={k}>{format(k, { weekday: 'narrow' })}<i className={h.done.includes(k) ? 'on' : ''} /></span>)}
      </div>
    </li>)}</ul> : <p className="hint">Add something you want to do every day, like water or reading.</p>}
    <form className="add-row" onSubmit={add}>
      <input dir="auto" value={name} onChange={e => setName(e.target.value)} placeholder="New habit" aria-label="New habit" />
      <button type="submit" className="round solid" aria-label="Add habit"><Plus size={22} strokeWidth={3} /></button>
    </form>
  </section>;
}

const moods = [['😍', 'Lovely'], ['🙂', 'Good'], ['😐', 'Okay'], ['😔', 'Low'], ['😩', 'Tired']] as const;

export function DayNotes({ planner, day }: { planner: Planner; day: string }) {
  const saved = planner.extras.notes[day] ?? { mood: '', text: '' };
  const set = (patch: Partial<typeof saved>) => planner.saveExtra('notes', all => ({ ...all, [day]: { ...{ mood: '', text: '' }, ...all[day], ...patch } }));
  return <section className="card notes">
    <h2>Mood and notes</h2>
    <div className="moods">
      {moods.map(([face, label]) => <button type="button" key={label} aria-pressed={saved.mood === label} onClick={() => set({ mood: saved.mood === label ? '' : label })}><span aria-hidden>{face}</span>{label}</button>)}
    </div>
    {/* Keyed by day so each day gets its own box; saved as you leave it. */}
    <textarea key={day} dir="auto" defaultValue={saved.text} placeholder="A few words about this day" aria-label="Notes for this day" onBlur={e => set({ text: e.target.value })} />
  </section>;
}
