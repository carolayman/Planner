import { useState } from 'react';
import { Moon, RefreshCw, Sun } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import Backup from './Backup';
import type { Planner } from '@/hooks/usePlanner';
import { Art } from './ui';

type Props = { planner: Planner; theme: 'light' | 'dark'; setTheme: (t: 'light' | 'dark') => void };

export default function Settings({ planner, theme, setTheme }: Props) {
  const { user } = planner;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (!email.trim() || password.length < 6) { setMessage('Enter your email and a password with at least 6 characters.'); return; }
    setBusy(true); setMessage('');
    try {
      const credentials = { email: email.trim(), password };
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp(credentials);
        if (error) throw error;
        setMessage(data.session ? 'Account created ♡' : 'Check your email to confirm your account, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword(credentials);
        if (error) throw error;
      }
      setPassword('');
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Couldn’t sign in. Please try again.'); }
    finally { setBusy(false); }
  }

  return <div className="settings">
    <h1 className="page-title">Settings</h1>

    <section className="card">
      <h2>Look</h2>
      <div className="segmented wide">
        <button type="button" aria-pressed={theme === 'light'} onClick={() => setTheme('light')}><Sun size={18} />Light</button>
        <button type="button" aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}><Moon size={18} />Cozy night</button>
      </div>
    </section>

    <Backup planner={planner} />

    <section className="card account">
      <header><h2>Account</h2><Art name="girl" className="account-girl" size={600} /></header>
      {!supabase ? <p className="hint">Cloud backup isn’t connected yet. Your tasks are saved on this device. To turn on accounts, add your Supabase keys as described in SETUP_GUIDE.md.</p>
        : user ? <>
          <p>Signed in as <strong>{user.email}</strong></p>
          <p className="hint" role="status">{planner.syncMessage}</p>
          <div className="row">
            <button type="button" className="pill-btn" onClick={planner.syncNow}><RefreshCw size={16} />Sync now</button>
            <button type="button" className="pill-btn soft" onClick={planner.signOut}>Sign out</button>
          </div>
        </> : <form onSubmit={submit}>
          <p className="hint">Sign in to back up your planner and use it on another device. The app works without an account.</p>
          <p className="hint warn">If your account already holds tasks, signing in on a new device replaces that device’s list with them.</p>
          <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label>Password<input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} /></label>
          <button type="submit" className="pill-btn big" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
          <button type="button" className="link" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage(''); }}>{mode === 'signin' ? 'New here? Create an account' : 'I already have an account'}</button>
        </form>}
      {message && <p className="message" role="status">{message}</p>}
    </section>

    <section className="card">
      <h2>Keep it on your iPhone</h2>
      <p className="hint">Open the app in Safari, tap Share, then Add to Home Screen. After the first visit it opens without internet too.</p>
      <p className="hint">Your tasks live inside that home screen app. Back them up with an account before you remove it.</p>
    </section>
  </div>;
}
