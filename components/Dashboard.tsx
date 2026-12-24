'use client';
import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Heart, House, LayoutGrid, ListChecks, Moon, Settings as Cog, Star, Sun } from 'lucide-react';
import { usePlanner } from '@/hooks/usePlanner';
import type { Task } from '@/lib/types';
import Home from './Home';
import CategoryView from './CategoryView';
import { Categories, Important } from './Lists';
import Settings from './Settings';
import AllTasks from './AllTasks';
import PlannerPage from './PlannerPage';
import { DeleteSheet, EditSheet } from './Sheets';
import { Art } from './ui';

type View = 'home' | 'planner' | 'categories' | 'tasks' | 'important' | 'settings';
const nav = [
  { id: 'home', label: 'Home', Icon: House },
  { id: 'planner', label: 'Planner', Icon: CalendarDays },
  { id: 'categories', label: 'Categories', Icon: LayoutGrid },
  { id: 'tasks', label: 'Tasks', Icon: ListChecks },
  { id: 'important', label: 'Important', Icon: Star },
  { id: 'settings', label: 'Settings', Icon: Cog },
] as const;

export default function Dashboard() {
  const planner = usePlanner();
  const [view, setView] = useState<View>('home');
  const [openId, setOpenId] = useState<string | null>(null);
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const closeEdit = useCallback(() => setEditing(null), []);
  const closeDelete = useCallback(() => setDeleting(null), []);

  useEffect(() => { setThemeState(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'); }, []);
  function setTheme(next: 'light' | 'dark') {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#2E1E2B' : '#FFE4EC');
    try { localStorage.setItem('wsht-theme', next); } catch { /* private mode */ }
  }

  if (!planner.ready) return <main className="loading"><Art name="star" size={360} /><p role="status">{planner.loadError || 'Opening your planner…'}</p></main>;

  const { categories } = planner;
  const ids = new Set(categories.map(c => c.id));
  const tasks = planner.tasks.filter(t => ids.has(t.categoryId));
  const open = categories.find(c => c.id === openId);
  const go = (v: View) => { setView(v); setOpenId(null); window.scrollTo(0, 0); };
  const openCategory = (id: string) => { setOpenId(id); window.scrollTo(0, 0); };
  const shared = { planner, categories, tasks, openCategory };

  return <div className="shell">
    <aside className="sidebar">
      <div className="avatar"><Art name="girl" size={600} /></div>
      <p>Hi, Carol ♡</p>
      <nav aria-label="Main">
        {nav.map(({ id, label, Icon }) => <button type="button" key={id} aria-current={view === id ? 'page' : undefined} onClick={() => go(id)}><Icon size={20} /><span>{label}</span></button>)}
      </nav>
      <Art name="plant" className="side-plant" />
    </aside>

    <main className="content">
      <header className="topbar">
        <button type="button" className="avatar" onClick={() => go('settings')} aria-label="Account and settings"><Art name="girl" size={600} /></button>
        <button type="button" className="wordmark" onClick={() => go('home')}>We Still Have Time <Heart size={17} fill="currentColor" /></button>
        <button type="button" className="round" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={theme === 'light' ? 'Switch to night mode' : 'Switch to light mode'}>{theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}</button>
      </header>

      {open ? <CategoryView key={open.id} category={open} planner={planner} onBack={() => setOpenId(null)} onEdit={setEditing} onDelete={setDeleting} />
        : view === 'home' ? <Home {...shared} showImportant={() => go('important')} showPlanner={() => go('planner')} />
        : view === 'planner' ? <PlannerPage {...shared} />
        : view === 'categories' ? <Categories {...shared} />
        : view === 'tasks' ? <AllTasks {...shared} onEdit={setEditing} onDelete={setDeleting} />
        : view === 'important' ? <Important {...shared} />
        : <Settings planner={planner} theme={theme} setTheme={setTheme} />}
    </main>

    <nav className="tabbar" aria-label="Main">
      {nav.filter(n => n.id !== 'settings').map(({ id, label, Icon }) => <button type="button" key={id} aria-current={view === id ? 'page' : undefined} onClick={() => go(id)}><Icon size={22} /><span>{label}</span></button>)}
    </nav>

    {editing && <EditSheet task={editing} planner={planner} onClose={closeEdit} />}
    {deleting && <DeleteSheet task={deleting} planner={planner} onClose={closeDelete} />}
  </div>;
}
