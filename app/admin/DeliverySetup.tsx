'use client';
import { useState } from 'react';
import type { Sender } from '@/lib/settings';

// The pickup address couriers collect from. Checked with Shipbubble before it's saved.
export default function DeliverySetup({ initial, mode }: { initial: Sender | null; mode: string }) {
  const [sender, setSender] = useState(initial);
  const [editing, setEditing] = useState(!initial);
  const [f, setF] = useState({ name: initial?.name || 'Egoist', email: initial?.email || '', phone: initial?.phone || '', address: initial?.address || '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch('/api/admin/shipping', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(f) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) return setErr(j?.error || 'Could not save. Check your connection.');
    setSender(j.sender); setEditing(false);
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF(p => ({ ...p, [k]: e.target.value }));

  return (
    <section className="card">
      <h2>Delivery setup</h2>
      {mode === 'off' ? (
        <p className="muted">Add your Shipbubble API key on Vercel (<b>SHIPBUBBLE_API_KEY</b>) to set up delivery.</p>
      ) : !editing && sender ? (
        <>
          <p className="muted">Couriers collect from:</p>
          <p>{sender.formatted}<br /><span className="muted small">{sender.name} · {sender.phone} · {sender.email}</span></p>
          <button type="button" className="link" onClick={() => setEditing(true)}>Change pickup address</button>
        </>
      ) : (
        <form onSubmit={submit} className="stack">
          <p className="muted">Where couriers collect orders from. Shipbubble checks the address before it&apos;s saved. Checkout stays closed until this is set.</p>
          <label className="field">Name on the pickup<input value={f.name} onChange={set('name')} required maxLength={80} /></label>
          <label className="field">Phone the courier calls<input value={f.phone} onChange={set('phone')} inputMode="tel" required maxLength={24} /></label>
          <label className="field">Email<input type="email" value={f.email} onChange={set('email')} required maxLength={120} autoCapitalize="none" /></label>
          <label className="field">Full pickup address<input value={f.address} onChange={set('address')} required maxLength={300} placeholder="Street, area, city, state" /></label>
          <div className="row-btns">
            <button className="btn" disabled={busy}>{busy ? 'Checking…' : 'Save pickup address'}</button>
            {sender && <button type="button" className="link" onClick={() => setEditing(false)}>Cancel</button>}
          </div>
          <p className="err" role="alert">{err}</p>
        </form>
      )}
    </section>
  );
}
