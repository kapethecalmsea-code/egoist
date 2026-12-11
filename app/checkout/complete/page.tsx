import type { Metadata } from 'next';
import { confirmPayment, getOrder } from '@/lib/orders';
import { getSettings } from '@/lib/settings';
import { emailReady } from '@/lib/email';
import { findTransactionId } from '@/lib/flutterwave';
import { naira } from '@/lib/products';
import ClearBag from './ClearBag';
import ShareStory from './ShareStory';
import RememberOrder from '../../order/[id]/RememberOrder';
import '../checkout.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Order · Egoist', robots: { index: false, follow: false } };

type Params = { status?: string; tx_ref?: string; transaction_id?: string };

// Flutterwave sends the buyer back here. The payment is confirmed with Flutterwave directly before anything is shown as paid.
export default async function Complete({ searchParams }: { searchParams: Promise<Params> }) {
  const { status = '', tx_ref = '', transaction_id = '' } = await searchParams;
  let order = await getOrder(tx_ref);
  let confirmed = order?.status !== undefined && order.status !== 'pending_payment';
  let problem = '';
  const retry = order && !confirmed && !status && !transaction_id;   // the "Refresh" button: look the payment up by order number
  const txId = transaction_id || (retry ? await findTransactionId(tx_ref) : null);
  if (order && !confirmed && txId && (retry || /success|complet/i.test(status))) {
    try {
      const r = await confirmPayment(tx_ref, txId);
      order = r.order ?? order; confirmed = r.ok;
      if (!r.ok) problem = r.reason || 'unconfirmed';
    } catch (e) { console.error('confirm on return failed', e); problem = 'unreachable'; }
  }

  const { contact } = await getSettings();
  const mine = order ? `/order/${order.id}?k=${order.key}` : '';
  return (
    <main className="co">
      <header className="co-top">
        <a href="/" className="co-back">← Back to the drop</a>
        <img src="/crest-flat.webp" alt="Egoist" className="co-crest" />
      </header>
      {!order ? (
        <><h1>Order not found</h1><p className="co-msg">We couldn&apos;t find that order. If you were charged, contact us with your Flutterwave receipt.</p></>
      ) : confirmed ? (
        <>
          <ClearBag usedCode={!!order.giveawayCode} />
          {order.key && <RememberOrder id={order.id} url={mine} />}
          <h1>Ego protected.</h1>
          <p className="co-msg">Payment received. Your order is <b className="co-gold">{order.id}</b>.{emailReady() ? ` A receipt is on its way to ${order.customer.email}.` : ''}</p>
          <section className="co-card">
            <ul className="co-items co-items-plain">{order.lines.map((l, i) => <li key={i}><span>{l.name} · {l.size}</span><span className="co-price">{naira(l.price)}</span></li>)}</ul>
            <table className="co-sum"><tbody>
              {order.discount > 0 && <tr><td>Free-tee code</td><td>−{naira(order.discount)}</td></tr>}
              <tr><td>Delivery · {order.delivery.courier}</td><td>{naira(order.delivery.fee)}</td></tr>
              <tr className="co-total"><td>Paid</td><td>{naira(order.total)}</td></tr>
            </tbody></table>
            <p className="co-hint">Delivering to {order.delivery.address}.{order.delivery.eta ? ` Courier estimate: ${order.delivery.eta}.` : ''}</p>
          </section>
          {order.key && <a className="co-btn" href={mine}>Track your order</a>}
          {order.key && <p className="co-hint">Your order page shows where your tee is, from now until it reaches you. This browser remembers it: tap Your order in the bag to get back to it.</p>}
          <ShareStory instagram={contact.instagram} />
          <a className="co-btn ghost" href="/">Back to the drop</a>
        </>
      ) : /cancel/i.test(status) ? (
        <><h1>Payment cancelled</h1><p className="co-msg">Nothing was charged. Your bag is still saved.</p><a className="co-btn" href="/checkout">Back to checkout</a></>
      ) : (
        <>
          <h1>Checking your payment</h1>
          <p className="co-msg">We haven&apos;t been able to confirm payment for order <b className="co-gold">{order.id}</b> yet{problem === 'mismatch' ? ' (the amount didn’t match, so we’ve flagged it for a person to check)' : ''}. If you were charged, you don&apos;t need to pay again: it usually confirms within a few minutes. Refresh this page, or contact us with your order number.</p>
          <a className="co-btn" href={`/checkout/complete?tx_ref=${encodeURIComponent(order.id)}`}>Refresh</a>
        </>
      )}
      <footer className="co-foot"><a href="/delivery">Delivery</a><a href="/returns">Returns</a><a href="/privacy">Privacy</a></footer>
    </main>
  );
}
