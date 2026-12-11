'use client';
import { useEffect, useMemo, useState } from 'react';
import type { Product, Size } from '@/lib/products';

type Props = { products: Record<string, Product>; stock: Record<Size, number | null>; states: string[] };
type Item = { id: string; size: Size };
type Courier = { courierId: string; serviceCode: string; name: string; image: string; price: number; eta: string; pickupEta: string; cheapest: boolean; fastest: boolean };
type Quote = { quoteId: string; address: string; couriers: Courier[] };
type Form = { name: string; email: string; phone: string; address: string; city: string; state: string; note: string };

const BAG = 'egoist-bag', FORM = 'egoist-checkout';
const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
const empty: Form = { name: '', email: '', phone: '', address: '', city: '', state: 'Lagos', note: '' };
const load = <T,>(k: string, fallback: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export default function CheckoutClient({ products, stock, states }: Props) {
  const [loaded, setLoaded] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [f, setF] = useState<Form>(empty);
  const [code, setCode] = useState('');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [pick, setPick] = useState<string>('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<'' | 'rates' | 'pay'>('');

  useEffect(() => {
    const bag = load<Item[]>(BAG, []).filter(i => products[i.id] && i.size in stock && stock[i.size] !== 0);
    setItems(bag.slice(0, 10));
    setF({ ...empty, ...load<Partial<Form>>(FORM, {}) });
    try { setCode(localStorage.getItem('egoist-code') || ''); } catch {}
    setLoaded(true);
  }, [products, stock]);

  useEffect(() => { if (loaded) save(FORM, { ...f, note: '' }); }, [f, loaded]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    setF(p => ({ ...p, [k]: v }));
    if (k === 'address' || k === 'city' || k === 'state' || k === 'email') { setQuote(null); setPick(''); }
    setErr('');
  };

  function remove(i: number) {
    const next = items.filter((_, j) => j !== i);
    setItems(next); save(BAG, next); setQuote(null); setPick('');
  }

  const subtotal = items.reduce((t, i) => t + (products[i.id]?.price ?? 0), 0);
  const codeLooksValid = /^EGO-?[A-Z0-9]{4}-?[A-Z0-9]{4}$/i.test(code.trim());
  const discount = codeLooksValid && items.length ? Math.min(...items.map(i => products[i.id].price)) : 0;
  const chosen = useMemo(() => quote?.couriers.find(c => `${c.courierId}|${c.serviceCode}` === pick) ?? null, [quote, pick]);
  const total = subtotal - discount + (chosen?.price ?? 0);

  async function getRates(e: React.FormEvent) {
    e.preventDefault();
    setBusy('rates'); setErr(''); setQuote(null); setPick('');
    const r = await fetch('/api/checkout/rates', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, items }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    setBusy('');
    if (!r?.ok) return setErr(j?.error || 'Check your connection and try again.');
    setQuote(j);
    const best = (j.couriers as Courier[]).find(c => c.cheapest) ?? j.couriers[0];
    if (best) setPick(`${best.courierId}|${best.serviceCode}`);
    setTimeout(() => document.getElementById('couriers')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function pay() {
    if (!quote || !chosen) return;
    setBusy('pay'); setErr('');
    const r = await fetch('/api/orders', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...f, items, quoteId: quote.quoteId, courierId: chosen.courierId, serviceCode: chosen.serviceCode, code: code.trim() || undefined }),
    }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (!r?.ok || !j?.payUrl) { setBusy(''); return setErr(j?.error || 'Check your connection and try again.'); }
    try { sessionStorage.setItem('egoist-last-order', j.id); } catch {}
    window.location.href = j.payUrl;
  }

  if (!loaded) return <p className="co-msg">Loading your bag…</p>;
  if (items.length === 0) return (
    <div className="co-empty"><p className="co-msg">Your bag is empty.</p><a className="co-btn" href="/">Back to the drop</a></div>
  );

  return (
    <div className="co-grid">
      <section className="co-card" aria-labelledby="bag-h">
        <h2 id="bag-h">Your bag</h2>
        <ul className="co-items">
          {items.map((it, i) => (
            <li key={i}>
              <img src={products[it.id].img} alt="" />
              <span><b>{products[it.id].name}</b><br />Size {it.size}</span>
              <span className="co-price">{naira(products[it.id].price)}</span>
              <button type="button" className="co-link" onClick={() => remove(i)} aria-label={`Remove ${products[it.id].name} size ${it.size}`}>Remove</button>
            </li>
          ))}
        </ul>
      </section>

      <form className="co-card" onSubmit={getRates} aria-labelledby="you-h">
        <h2 id="you-h">Your details</h2>
        <label>Full name<input value={f.name} onChange={set('name')} autoComplete="name" required maxLength={80} /></label>
        <label>Email<span className="co-hint">Your receipt and tracking link go here.</span><input type="email" value={f.email} onChange={set('email')} autoComplete="email" inputMode="email" required maxLength={120} /></label>
        <label>Phone<span className="co-hint">The courier calls this number.</span><input type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" inputMode="tel" required maxLength={24} placeholder="080…" /></label>
        <h2>Delivery address</h2>
        <label>Street address<input value={f.address} onChange={set('address')} autoComplete="street-address" required maxLength={200} placeholder="House number, street, nearest landmark" /></label>
        <div className="co-two">
          <label>City or area<input value={f.city} onChange={set('city')} autoComplete="address-level2" required maxLength={60} /></label>
          <label>State<select value={f.state} onChange={set('state')} autoComplete="address-level1" required>{states.map(s => <option key={s}>{s}</option>)}</select></label>
        </div>
        <label>Note for the courier <span className="co-hint">(optional)</span><textarea value={f.note} onChange={set('note')} rows={2} maxLength={300} /></label>
        {!quote && <button className="co-btn" disabled={busy !== ''}>{busy === 'rates' ? 'Checking your address…' : 'See delivery options'}</button>}
      </form>

      {quote && (
        <section className="co-card" id="couriers" aria-labelledby="ship-h">
          <h2 id="ship-h">Delivery</h2>
          <p className="co-hint co-addr">To {quote.address}</p>
          <div className="co-couriers" role="radiogroup" aria-label="Choose a courier">
            {quote.couriers.map(c => {
              const k = `${c.courierId}|${c.serviceCode}`;
              return (
                <label key={k} className={'co-courier' + (pick === k ? ' on' : '')}>
                  <input type="radio" name="courier" value={k} checked={pick === k} onChange={() => setPick(k)} />
                  {c.image ? <img src={c.image} alt="" /> : <span className="co-logo" aria-hidden="true">{c.name.slice(0, 1)}</span>}
                  <span className="co-cname"><b>{c.name}</b>{c.eta && <small>{c.eta}</small>}{(c.cheapest || c.fastest) && <em>{c.cheapest ? 'Cheapest' : 'Fastest'}</em>}</span>
                  <span className="co-price">{naira(c.price)}</span>
                </label>
              );
            })}
          </div>
        </section>
      )}

      {quote && (
        <section className="co-card" aria-labelledby="pay-h">
          <h2 id="pay-h">Payment</h2>
          <label>Free-tee code <span className="co-hint">(if you found the giveaway)</span>
            <input value={code} onChange={e => { setCode(e.target.value.toUpperCase()); setErr(''); }} autoCapitalize="characters" spellCheck={false} maxLength={14} placeholder="EGO-XXXX-XXXX" />
          </label>
          <table className="co-sum">
            <tbody>
              <tr><td>Items</td><td>{naira(subtotal)}</td></tr>
              {discount > 0 && <tr><td>Free-tee code <small>(checked when you pay)</small></td><td>−{naira(discount)}</td></tr>}
              <tr><td>Delivery{chosen ? ` · ${chosen.name}` : ''}</td><td>{chosen ? naira(chosen.price) : '—'}</td></tr>
              <tr className="co-total"><td>Total</td><td>{naira(total)}</td></tr>
            </tbody>
          </table>
          <button type="button" className="co-btn" onClick={pay} disabled={!chosen || busy !== ''}>{busy === 'pay' ? 'Opening Flutterwave…' : `Pay ${naira(total)}`}</button>
          <p className="co-hint co-terms">You pay on Flutterwave&apos;s secure page by card, bank transfer or USSD. All sales are final; see <a href="/returns">returns</a>, <a href="/delivery">delivery</a> and <a href="/privacy">privacy</a>.</p>
        </section>
      )}
      <p className="co-err" role="alert">{err}</p>
    </div>
  );
}
