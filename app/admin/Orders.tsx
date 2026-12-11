'use client';
import { useState } from 'react';
import type { Order } from '@/lib/orders';

const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
const when = (iso: string) => new Date(iso).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });
const LABEL: Record<Order['status'], string> = { pending_payment: 'Not paid', paid: 'Paid · book delivery', booked: 'Courier booked', delivered: 'Delivered', cancelled: 'Cancelled' };
const waLink = (phone: string, text: string) => {
  let d = phone.replace(/\D/g, '');
  if (d.startsWith('0') && d.length === 11) d = '234' + d.slice(1);
  return d ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : '';
};

export default function Orders({ initial, ordersOpen }: { initial: Order[]; ordersOpen: boolean }) {
  const [orders, setOrders] = useState(initial);
  const [show, setShow] = useState<'todo' | 'all'>('todo');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [recent, setRecent] = useState<string[]>([]);   // just booked: keep showing them until the page is refreshed

  const paid = orders.filter(o => o.status !== 'pending_payment');
  const todo = paid.filter(o => o.status === 'paid' || o.flags.length > 0 || recent.includes(o.id));
  const list = show === 'todo' ? todo : orders;

  async function bookDelivery(id: string) {
    setBusy(id); setMsg(m => ({ ...m, [id]: '' }));
    const r = await fetch('/api/admin/orders/book', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderId: id }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    setBusy('');
    if (!r?.ok) return setMsg(m => ({ ...m, [id]: j?.error || 'Could not book. Check your connection.' }));
    setOrders(os => os.map(o => (o.id === id ? j.order : o)));
    setRecent(r => [...r, id]);
    setMsg(m => ({ ...m, [id]: j.emailed ? 'Booked. The buyer has been emailed. Their order page shows the tracking too.' : 'Booked. Their order page now shows the tracking. Order emails aren\u2019t set up, so send them the link on WhatsApp.' }));
  }

  return (
    <section className="card">
      <div className="orders-head">
        <h2>Orders</h2>
        <div className="unit" role="tablist" aria-label="Which orders">
          <button type="button" role="tab" aria-selected={show === 'todo'} className={show === 'todo' ? 'on' : ''} onClick={() => setShow('todo')}>To do ({todo.length})</button>
          <button type="button" role="tab" aria-selected={show === 'all'} className={show === 'all' ? 'on' : ''} onClick={() => setShow('all')}>All ({orders.length})</button>
        </div>
      </div>
      {list.length === 0 ? (
        <p className="empty">{show === 'todo' ? (paid.length ? 'Nothing to do. Every paid order is booked.' : ordersOpen ? 'No paid orders yet.' : 'No orders yet. Ordering is switched off.') : 'No orders yet.'}</p>
      ) : (
        <div className="orders">
          {list.map(o => {
            const first = o.customer.name.split(' ')[0] || o.customer.name;
            const page = o.key ? `${o.site}/order/${o.id}?k=${o.key}` : '';
            const wa = waLink(o.customer.phone, o.shipment
              ? `Hi ${first}, your Egoist order ${o.id} is with ${o.shipment.courier}. Follow it here: ${page || o.shipment.trackingUrl}`
              : `Hi ${first}, thanks for your Egoist order ${o.id}. ${page ? `You can follow it here: ${page}` : ''}`);
            return (
              <article key={o.id} className={'order s-' + o.status}>
                <header><b className="mono">{o.id}</b><span className="badge">{LABEL[o.status]}</span></header>
                <p className="muted small">{when(o.createdAt)}{o.payment ? ` · paid ${naira(o.payment.amount)}${o.payment.mode !== 'live' ? ` (${o.payment.mode})` : ''}` : ''}</p>
                {o.flags.map((f, i) => <p key={i} className="flag">⚠ {f}</p>)}
                <p>{o.lines.map(l => `${l.name} (${l.size})`).join(', ')}{o.discount ? ` · free-tee code ${o.giveawayCode}` : ''}</p>
                <p>{o.customer.name} · <a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a> · {o.customer.email}<br />{o.delivery.address}{o.customer.note ? <><br /><span className="muted">Note: {o.customer.note}</span></> : null}</p>
                <p>{o.delivery.courier} · {naira(o.delivery.fee)}{o.delivery.eta ? ` · ${o.delivery.eta}` : ''} · <b>{naira(o.total)}</b></p>
                {o.shipment && <p className="muted small">Shipment {o.shipment.id}: {o.shipment.status} · updated {when(o.shipment.updatedAt)}</p>}
                <div className="row-btns">
                  {o.status === 'paid' && <button type="button" className="btn" disabled={busy === o.id} onClick={() => bookDelivery(o.id)}>{busy === o.id ? 'Booking…' : 'Book delivery'}</button>}
                  {o.shipment?.trackingUrl && <a className="link" href={o.shipment.trackingUrl} target="_blank" rel="noopener">Tracking</a>}
                  {wa && o.status !== 'pending_payment' && <a className="link" href={wa} target="_blank" rel="noopener">WhatsApp buyer</a>}
                  {page && <a className="link" href={page} target="_blank" rel="noopener noreferrer">Buyer&apos;s page</a>}
                </div>
                {msg[o.id] && <p className="ok small" role="status">{msg[o.id]}</p>}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
