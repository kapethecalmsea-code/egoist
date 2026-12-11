'use client';
import { useState } from 'react';
import type { WaitEntry } from '@/lib/waitlist';

const when = (iso: string) => new Date(iso).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });
const REASON = { soldout: 'Sold out', launch: 'Before launch' } as const;

/** People waiting for a message: copy them into a WhatsApp broadcast or an email, or download them. */
export default function Waitlist({ initial }: { initial: WaitEntry[] }) {
  const [list, setList] = useState(initial);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const numbers = list.filter(e => e.kind === 'whatsapp').map(e => e.contact);
  const emails = list.filter(e => e.kind === 'email').map(e => e.contact);

  async function copy(items: string[], what: string) {
    try { await navigator.clipboard.writeText(items.join('\n')); setMsg(`Copied ${items.length} ${what}.`); }
    catch { setMsg('Copying is blocked here. Use Download instead.'); }
  }
  function download() {
    const rows = [['contact', 'type', 'joined', 'when'], ...list.map(e => [e.contact, e.kind, REASON[e.reason], e.at])];
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `egoist-waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function remove(id: string) {
    setBusy(id); setMsg('');
    const r = await fetch('/api/admin/waitlist', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }).catch(() => null);
    setBusy('');
    if (!r?.ok && r?.status !== 404) return setMsg('Could not remove. Check your connection.');
    setList(l => l.filter(e => e.id !== id)); setMsg('Removed.');
  }

  return (
    <section className="card">
      <h2>Waitlist</h2>
      <p className="muted">People who asked for a message when checkout opens or the next drop lands. {numbers.length} on WhatsApp, {emails.length} by email. Remove anyone who asks.</p>
      {list.length > 0 && (
        <div className="row-btns">
          {numbers.length > 0 && <button type="button" className="link" onClick={() => copy(numbers, 'numbers')}>Copy numbers</button>}
          {emails.length > 0 && <button type="button" className="link" onClick={() => copy(emails, 'emails')}>Copy emails</button>}
          <button type="button" className="link" onClick={download}>Download (CSV)</button>
        </div>
      )}
      {msg && <p className="ok small" role="status">{msg}</p>}
      {list.length === 0 ? <p className="empty">Nobody yet. The sign-up shows in the bag before checkout opens, and on the tee once every size is sold out.</p> : (
        <table className="list">
          <thead><tr><th>Contact</th><th>Joined</th><th></th></tr></thead>
          <tbody>{list.slice(0, 200).map(e => (
            <tr key={e.id}>
              <td><a href={e.kind === 'email' ? `mailto:${e.contact}` : `https://wa.me/${e.contact.replace(/\D/g, '')}`} target="_blank" rel="noopener">{e.contact}</a></td>
              <td>{when(e.at)}<br /><span className="muted small">{REASON[e.reason]}</span></td>
              <td><button type="button" className="link" disabled={busy === e.id} onClick={() => remove(e.id)}>Remove</button></td>
            </tr>
          ))}</tbody>
        </table>
      )}
      {list.length > 200 && <p className="muted small">Showing the newest 200. Download for everyone.</p>}
    </section>
  );
}
