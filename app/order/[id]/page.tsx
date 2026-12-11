import type { Metadata } from 'next';
import { getOrderForBuyer } from '@/lib/orders';
import { getSettings, whatsappLink } from '@/lib/settings';
import { naira } from '@/lib/products';
import { courierWords, stage, stageTimes } from '@/lib/tracking';
import RememberOrder from './RememberOrder';
import '../../checkout/checkout.css';
import './order.css';

export const dynamic = 'force-dynamic';
// no-referrer: the page's link holds the order's key, so it must not leak to the courier's site
export const metadata: Metadata = { title: 'Your order · Egoist', robots: { index: false, follow: false }, referrer: 'no-referrer' };

const when = (iso?: string) => iso ? new Date(iso).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }) : '';
const STEPS = ['Paid', 'Courier booked', 'On the way', 'Delivered'] as const;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string | string[] }> };

// The buyer's own order page: where their tee is, from payment to their door. Opens only with the private link.
export default async function OrderPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { k } = await searchParams;
  const [order, settings] = await Promise.all([getOrderForBuyer(id, typeof k === 'string' ? k : ''), getSettings()]);
  const { whatsapp, email, instagram } = settings.contact;
  const help = (orderId?: string) => {
    const ask = orderId ? `Hi Egoist, I'm asking about my order ${orderId}.` : 'Hi Egoist, I need help finding my order.';
    if (whatsapp) return <a href={whatsappLink(whatsapp, ask)} target="_blank" rel="noopener noreferrer">WhatsApp us</a>;
    if (email) return <a href={`mailto:${email}?subject=${encodeURIComponent(orderId ? `Order ${orderId}` : 'My order')}`}>Email us</a>;
    if (instagram) return <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer">Message us on Instagram</a>;
    return null;
  };

  const top = (
    <header className="co-top">
      <a href="/" className="co-back">← Back to the drop</a>
      <img src="/crest-flat.webp" alt="Egoist" className="co-crest" />
    </header>
  );
  if (!order) {
    return (
      <main className="co">
        {top}
        <h1>Order not found</h1>
        <p className="co-msg">This link doesn&apos;t open an order. Use the link from your confirmation page or your email.</p>
        {help() && <p className="co-msg">Can&apos;t find it? {help()} with your order number.</p>}
      </main>
    );
  }

  const s = stage(order), times = stageTimes(order), sh = order.shipment;
  const head = [
    ['Not paid yet.', 'We haven’t received payment for this order. If you were charged, contact us with your order number and don’t pay again.'],
    ['Paid. Packing it.', 'We’re booking your courier. Check back here: this page updates when they have it.'],
    ['Courier booked.', `${sh?.courier || order.delivery.courier} will pick it up from us soon.`],
    ['On its way.', `${sh?.courier || order.delivery.courier}: ${courierWords(sh?.status || '')}`.replace(/([^.])$/, '$1.')],
    ['Delivered.', 'It’s with you. Ego protected.'],
  ][s];
  const contact = help(order.id);

  return (
    <main className="co">
      <RememberOrder id={order.id} />
      {top}
      <p className="ord-id">Order <b>{order.id}</b> · {when(order.createdAt)}</p>
      <h1>{head[0]}</h1>
      <p className="co-msg">{head[1]}</p>

      <div className="co-grid">
        {s > 0 && (
          <section className="co-card" aria-label="Progress">
            <ol className="ord-steps">
              {STEPS.map((label, i) => {
                const n = (i + 1) as 1 | 2 | 3 | 4;
                const cls = n < s ? 'done' : n === s ? 'done now' : '';
                return <li key={label} className={cls} aria-current={n === s ? 'step' : undefined}>{label}{times[n] && n <= s ? <small>{when(times[n])}</small> : null}</li>;
              })}
            </ol>
          </section>
        )}

        {sh && (
          <section className="co-card" aria-labelledby="trk-h">
            <h2 id="trk-h">Delivery</h2>
            <p className="ord-line"><span>Courier</span><b>{sh.courier || order.delivery.courier}</b></p>
            <p className="ord-line"><span>Tracking number</span><b>{sh.id}</b></p>
            {sh.trackingUrl && <a className="co-btn" href={sh.trackingUrl} target="_blank" rel="noopener noreferrer">Track with the courier</a>}
            {sh.history.length > 0 && (
              <ul className="ord-history">
                {[...sh.history].reverse().slice(0, 12).map((h, i) => <li key={i}><span>{courierWords(h.status)}</span><small>{when(h.at)}</small></li>)}
              </ul>
            )}
          </section>
        )}

        <section className="co-card" aria-labelledby="ord-h">
          <h2 id="ord-h">Your order</h2>
          <ul className="co-items co-items-plain">{order.lines.map((l, i) => <li key={i}><span>{l.name} · {l.size}</span><span className="co-price">{naira(l.price)}</span></li>)}</ul>
          <table className="co-sum"><tbody>
            {order.discount > 0 && <tr><td>Free-tee code</td><td>−{naira(order.discount)}</td></tr>}
            <tr><td>Delivery · {order.delivery.courier}</td><td>{naira(order.delivery.fee)}</td></tr>
            <tr className="co-total"><td>{s > 0 ? 'Paid' : 'Total'}</td><td>{naira(order.total)}</td></tr>
          </tbody></table>
          <p className="co-hint">Delivering to {order.customer.name}, {order.delivery.address}.{s < 4 && order.delivery.eta ? ` Courier estimate: ${order.delivery.eta}.` : ''}</p>
        </section>

        {s < 4 && <a className="co-btn ord-refresh" href={`/order/${order.id}?k=${encodeURIComponent(String(k))}`}>Refresh</a>}
        {contact && <p className="co-hint ord-help">Questions about this order? {contact}.</p>}
        <p className="co-hint">Keep this link to yourself: it shows your delivery address.</p>
      </div>
      <footer className="co-foot"><a href="/delivery">Delivery</a><a href="/returns">Returns</a><a href="/privacy">Privacy</a></footer>
    </main>
  );
}
