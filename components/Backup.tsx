import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import type { Planner } from '@/hooks/usePlanner';
import { makeBackup, parseBackup, restoreBackup } from '@/lib/backup';
import { todayKey } from '@/lib/dates';

export default function Backup({ planner }: { planner: Planner }) {
  const [message, setMessage] = useState('');
  const input = useRef<HTMLInputElement>(null);

  async function save() {
    const data = await makeBackup();
    const file = new File([JSON.stringify(data)], `planner-backup-${todayKey()}.json`, { type: 'application/json' });
    // The share sheet is the reliable way to save a file from an iPhone home screen app.
    if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); setMessage('Backup shared. Check it is saved in Files.'); } catch { setMessage('Backup not saved.'); }
      return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file); link.download = file.name; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    setMessage('Backup downloaded.');
  }

  async function restore(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = parseBackup(await file.text());
      if (!window.confirm(`Replace everything on this device with the backup from ${new Date(data.savedAt).toLocaleDateString('en-GB')} (${data.tasks.length} tasks)?`)) return;
      await restoreBackup(data);
      await planner.reload();
      setMessage(`Restored ${data.tasks.length} tasks.`);
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Couldn’t restore that file.'); }
  }

  return <section className="card">
    <h2>Backup</h2>
    <p className="hint">Save a copy of your tasks, habits and notes to Files. Do it now and then, and before removing the app.</p>
    <div className="row">
      <button type="button" className="pill-btn" onClick={save}><Download size={16} />Save backup</button>
      <button type="button" className="pill-btn soft" onClick={() => input.current?.click()}><Upload size={16} />Restore</button>
    </div>
    <input ref={input} type="file" accept=".json,application/json" hidden onChange={restore} />
    {message && <p className="message" role="status">{message}</p>}
  </section>;
}
