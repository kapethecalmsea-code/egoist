'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Settings } from '@/lib/settings';
import type { Order } from '@/lib/orders';
import { SIZES, type Size } from '@/lib/products';
import Alerts from './Alerts';
import DeliverySetup from './DeliverySetup';
import Orders from './Orders';
import Waitlist from './Waitlist';
import type { WaitEntry } from '@/lib/waitlist';

type Giveaway = { limit: number; codes: { code: string; slot: number; claimedAt: string; redeemed: { orderId: string; at: string } | null }[] };
type Modes = { payments: string; shipping: string; email: boolean };
type Defaults = { returns: string; delivery: string; privacy: string };
type Props = { initial: Settings; giveaway: Giveaway; orders: Order[]; waitlist: WaitEntry[]; ordersOpen: boolean; alertKey: string; alertDevices: number; modes: Modes; defaults: Defaults };

const MODE: Record<string, string> = { off: 'Not set up', mock: 'Mock (local test)', test: 'Test mode', live: 'Live' };

const when = (iso: string) => new Date(iso).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });

export default function AdminPanel({ initial, giveaway, orders, waitlist, ordersOpen, alertKey, alertDevices, modes, defaults }: Props) {
  const router = useRouter();
  const withDrafts = (x: Settings): Settings => ({ ...x, returnsPolicy: x.returnsPolicy || defaults.returns, policies: { delivery: x.policies.delivery || defaults.delivery, privacy: x.policies.privacy || defaults.privacy } });
  const [s, setS] = useState<Settings>(() => withDrafts(initial));
  const [stock, setStock] = useState<Record<Size, string>>(() => Object.fromEntries(SIZES.map(z => [z, initial.stock[z] === null ? '' : String(initial.stock[z])])) as Record<Size, string>);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const row = (z: Size, k: 'chest' | 'length', v: string) =>
    setS(p => ({ ...p, sizeGuide: { ...p.sizeGuide, rows: { ...p.sizeGuide.rows, [z]: { ...p.sizeGuide.rows[z], [k]: v } } } }));
  const contact = (k: keyof Settings['contact'], v: string) => setS(p => ({ ...p, contact: { ...p.contact, [k]: v } }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const draft = (v: string, d: string) => (v.trim() === d.trim() ? '' : v);
    const body = { ...s, returnsPolicy: draft(s.returnsPolicy, defaults.returns), policies: { delivery: draft(s.policies.delivery, defaults.delivery), privacy: draft(s.policies.privacy, defaults.privacy) },
      stock: Object.fromEntries(SIZES.map(z => [z, stock[z].trim() === '' ? null : Number(stock[z])])) };
    const r = await fetch('/api/admin/settings', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) return setMsg({ ok: false, text: j?.error || 'Could not save. Check your connection.' });
    setS(withDrafts(j.settings));
    setStock(Object.fromEntries(SIZES.map(z => [z, j.settings.stock[z] === null ? '' : String(j.settings.stock[z])])) as Record<Size, string>);
    setMsg({ ok: true, text: 'Saved. The store shows it on the next visit.' });
  }

  async function signOut() {
    await fetch('/api/admin/login', { method: 'DELETE' }).catch(() => null);
    router.refresh();
  }

  const used = giveaway.codes.filter(c => c.redeemed).length;

  return (
    <main className="admin">
      <header className="top">
        <h1>Egoist · Owner</h1>
        <div className="row">
          <a className="link" href="/" target="_blank" rel="noopener">View store</a>
          <button type="button" className="link" onClick={signOut}>Sign out</button>
        </div>
      </header>

      <section className="status" aria-label="Status">
        <div><span>Orders</span><b className={ordersOpen ? 'on' : ''}>{ordersOpen ? 'Open' : 'Off until checkout'}</b></div>
        <div><span>Giveaway</span><b>{giveaway.codes.length} of {giveaway.limit} claimed · {used} used</b></div>
        <div><span>Payments</span><b className={modes.payments === 'live' ? 'on' : ''}>{MODE[modes.payments]}</b></div>
        <div><span>Delivery</span><b className={modes.shipping === 'live' ? 'on' : ''}>{MODE[modes.shipping]}</b></div>
        <div><span>Order emails</span><b>{modes.email ? 'On' : 'Not set up'}</b></div>
        <div><span>Waitlist</span><b className={waitlist.length ? 'on' : ''}>{waitlist.length} waiting</b></div>
      </section>

      <Orders initial={orders} ordersOpen={ordersOpen} />

      <Waitlist initial={waitlist} />

      <Alerts publicKey={alertKey} devices={alertDevices} />

      <DeliverySetup initial={initial.shipping.sender} mode={modes.shipping} />

      <form onSubmit={save}>
        <section className="card">
          <h2>Stock per size</h2>
          <p className="muted">Units left. Leave blank to not track a size. Put 0 to show it as sold out. Sizes with 3 or fewer show “N left” on the store.</p>
          <div className="sizes">
            {SIZES.map(z => (
              <label key={z}><span>{z}</span>
                <input inputMode="numeric" pattern="[0-9]*" value={stock[z]} placeholder="—" aria-label={`Stock for size ${z}`}
                  onChange={e => setStock(p => ({ ...p, [z]: e.target.value.replace(/\D/g, '').slice(0, 6) }))} />
              </label>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Size guide</h2>
          <p className="muted">Measure the tee flat. The guide appears on the store once any measurement is filled in.</p>
          <div className="unit" role="radiogroup" aria-label="Unit">
            {(['in', 'cm'] as const).map(u => (
              <button type="button" key={u} role="radio" aria-checked={s.sizeGuide.unit === u} className={s.sizeGuide.unit === u ? 'on' : ''}
                onClick={() => setS(p => ({ ...p, sizeGuide: { ...p.sizeGuide, unit: u } }))}>{u === 'in' ? 'Inches' : 'Centimetres'}</button>
            ))}
          </div>
          <table className="guide">
            <thead><tr><th>Size</th><th>Chest</th><th>Length</th></tr></thead>
            <tbody>
              {SIZES.map(z => (
                <tr key={z}>
                  <td>{z}</td>
                  <td><input value={s.sizeGuide.rows[z].chest} onChange={e => row(z, 'chest', e.target.value)} aria-label={`Chest for ${z}`} maxLength={12} /></td>
                  <td><input value={s.sizeGuide.rows[z].length} onChange={e => row(z, 'length', e.target.value)} aria-label={`Length for ${z}`} maxLength={12} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>Parcel</h2>
          <p className="muted">One packed tee, used to get delivery prices. Each extra tee in an order adds 2 cm to the height. Check these against your real mailer bag.</p>
          <div className="parcel">
            {([['weightKg', 'Weight (kg)'], ['length', 'Length (cm)'], ['width', 'Width (cm)'], ['height', 'Height (cm)']] as const).map(([k, label]) => (
              <label key={k} className="field">{label}
                <input inputMode="decimal" value={String(s.shipping.parcel[k])} onChange={e => { const v = e.target.value.replace(/[^\d.]/g, '').slice(0, 6); setS(p => ({ ...p, shipping: { ...p.shipping, parcel: { ...p.shipping.parcel, [k]: v as unknown as number } } })); }} />
              </label>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Contact</h2>
          <p className="muted">Each one shows as a link in the store footer once filled in.</p>
          <label className="field">Instagram handle<input value={s.contact.instagram} onChange={e => contact('instagram', e.target.value)} placeholder="yourhandle" autoCapitalize="none" /></label>
          <label className="field">WhatsApp number<input value={s.contact.whatsapp} onChange={e => contact('whatsapp', e.target.value)} placeholder="080… or +234…" inputMode="tel" /></label>
          <label className="field">Email<input value={s.contact.email} onChange={e => contact('email', e.target.value)} type="email" autoCapitalize="none" /></label>
        </section>

        <section className="card">
          <h2>Policies</h2>
          <p className="muted">Shown at /returns, /delivery and /privacy, linked from the footer and checkout. These start as drafts written for Egoist: read them and change anything that isn&apos;t how you work. A blank line starts a new paragraph.</p>
          <label className="field">Returns<textarea rows={5} value={s.returnsPolicy} onChange={e => setS(p => ({ ...p, returnsPolicy: e.target.value }))} maxLength={4000} /></label>
          <label className="field">Delivery<textarea rows={7} value={s.policies.delivery} onChange={e => setS(p => ({ ...p, policies: { ...p.policies, delivery: e.target.value } }))} maxLength={4000} /></label>
          <label className="field">Privacy<textarea rows={10} value={s.policies.privacy} onChange={e => setS(p => ({ ...p, policies: { ...p.policies, privacy: e.target.value } }))} maxLength={8000} /></label>
        </section>

        <div className="save">
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          <p role="status" className={msg?.ok ? 'ok' : 'err'}>{msg?.text}</p>
        </div>
      </form>

      <section className="card">
        <h2>Giveaway codes</h2>
        <p className="muted">Found by double-tapping the crest. At most {giveaway.limit}, one per connection, each works once at checkout.</p>
        {giveaway.codes.length === 0 ? <p className="empty">Nobody has found it yet.</p> : (
          <table className="list">
            <thead><tr><th>Code</th><th>Claimed</th><th>Used</th></tr></thead>
            <tbody>{giveaway.codes.map(c => (
              <tr key={c.code}><td className="mono">{c.code}</td><td>{when(c.claimedAt)}</td><td>{c.redeemed ? `Order ${c.redeemed.orderId}` : 'Not yet'}</td></tr>
            ))}</tbody>
          </table>
        )}
      </section>

    </main>
  );
}
