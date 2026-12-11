import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { NIGERIAN_STATES, ordersOpen } from '@/lib/orders';
import { PRODUCTS } from '@/lib/products';
import { paymentsMode } from '@/lib/flutterwave';
import { shippingMode } from '@/lib/shipbubble';
import CheckoutClient from './CheckoutClient';
import './checkout.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Checkout · Egoist', robots: { index: false, follow: false } };

export default async function Checkout() {
  const settings = await getSettings();
  const open = ordersOpen();
  const pay = paymentsMode(), ship = shippingMode();
  const ready = open && pay !== 'off' && ship !== 'off' && !!settings.shipping.sender;
  const testing = pay === 'test' || pay === 'mock' || ship === 'test' || ship === 'mock';
  return (
    <main className="co">
      {testing && ready && <p className="co-test">Test mode: no real money moves and no courier is booked for real.</p>}
      <header className="co-top">
        <a href="/" className="co-back">← Back to the drop</a>
        <img src="/crest-flat.webp" alt="Egoist" className="co-crest" />
      </header>
      <h1>Checkout</h1>
      {!open ? (
        <p className="co-msg">Checkout opens soon. Your bag is saved on this phone until then.</p>
      ) : !ready ? (
        <p className="co-msg">Checkout isn&apos;t fully set up yet. Please check back soon.</p>
      ) : (
        <CheckoutClient products={PRODUCTS} stock={settings.stock} states={NIGERIAN_STATES} />
      )}
      <footer className="co-foot"><a href="/delivery">Delivery</a><a href="/returns">Returns</a><a href="/privacy">Privacy</a></footer>
    </main>
  );
}
