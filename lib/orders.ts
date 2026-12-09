import 'server-only';
import { randomBytes } from 'node:crypto';
import { listPaths, readJSON, writeJSON } from './storage';
import { PRODUCTS, SIZES, type Size } from './products';
import { getSettings } from './settings';
import { check, redeem } from './giveaway';
import { alertOwner } from './push';

// Orders are built but switched off until checkout (Flutterwave) is ready: set ORDERS_OPEN=true to turn them on.
export const ordersOpen = () => process.env.ORDERS_OPEN === 'true';

export type OrderLine = { id: string; name: string; size: Size; price: number };
export type Order = {
  id: string;
  createdAt: string;
  status: 'awaiting_payment' | 'paid' | 'cancelled';
  customer: { name: string; phone: string; address: string; note: string };
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  giveawayCode: string | null;
  deliveryFee: number | null;   // set when checkout and delivery pricing are built
  total: number;
};

type Fail = { ok: false; status: number; error: string };
const fail = (status: number, error: string): Fail => ({ ok: false, status, error });
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function placeOrder(body: unknown): Promise<{ ok: true; order: Order } | Fail> {
  if (!ordersOpen()) return fail(403, 'Orders open soon.');
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  const raw = Array.isArray(b.items) ? b.items.slice(0, 11) : [];
  if (raw.length === 0) return fail(400, 'Your bag is empty.');
  if (raw.length > 10) return fail(400, 'Ten items at most per order.');

  // prices and stock are checked here, never taken from the browser
  const { stock } = await getSettings();
  const lines: OrderLine[] = [];
  const wanted: Partial<Record<Size, number>> = {};
  for (const it of raw as Array<Record<string, unknown>>) {
    const p = PRODUCTS[String(it?.id)];
    const size = String(it?.size) as Size;
    if (!p || !SIZES.includes(size)) return fail(400, 'Something in your bag is no longer available.');
    wanted[size] = (wanted[size] ?? 0) + 1;
    lines.push({ id: p.id, name: p.name, size, price: p.price });
  }
  for (const [size, n] of Object.entries(wanted) as [Size, number][]) {
    const left = stock[size];
    if (left !== null && n > left) return fail(409, left === 0 ? `Size ${size} is sold out.` : `Only ${left} left in size ${size}.`);
  }

  const customer = { name: str(b.name, 80), phone: str(b.phone, 24), address: str(b.address, 300), note: str(b.note, 300) };
  if (customer.name.length < 2) return fail(400, 'Please add your name.');
  if (customer.phone.replace(/\D/g, '').length < 7) return fail(400, 'Please add a phone number we can reach.');
  if (customer.address.length < 5) return fail(400, 'Please add a delivery address.');

  const id = `EG-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;
  const subtotal = lines.reduce((t, l) => t + l.price, 0);

  // a giveaway code makes one tee free (delivery is still paid)
  let discount = 0, giveawayCode: string | null = null;
  if (typeof b.code === 'string' && b.code.trim()) {
    const c = await check(b.code);
    if (!c.ok) return fail(400, c.reason === 'used' ? 'That code has already been used.' : 'That code is not valid.');
    if (!(await redeem(c.code, id))) return fail(400, 'That code has already been used.');
    giveawayCode = c.code;
    discount = Math.min(...lines.map(l => l.price));
  }

  const order: Order = {
    id, createdAt: new Date().toISOString(), status: 'awaiting_payment', customer, lines,
    subtotal, discount, giveawayCode, deliveryFee: null, total: subtotal - discount,
  };
  await writeJSON(`orders/${id}.json`, order);
  await notify(order);
  return { ok: true, order };
}

/** Optional alert: point ORDER_WEBHOOK_URL at anything that accepts a JSON POST (Slack, Discord, Make, Zapier…). */
async function notify(order: Order) {
  await alertOwner({
    title: `New order · ₦${order.total.toLocaleString('en-NG')}`,
    body: `${order.lines.map(l => `${l.name} (${l.size})`).join(', ')} · ${order.customer.name}, ${order.customer.phone}`,
    url: '/admin', tag: order.id,
  });
  const url = process.env.ORDER_WEBHOOK_URL;
  if (!url) return;
  const text = `New Egoist order ${order.id}: ${order.lines.map(l => `${l.name} (${l.size})`).join(', ')} for ₦${order.total.toLocaleString('en-NG')} from ${order.customer.name}, ${order.customer.phone}`;
  try {
    await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, content: text, order }), signal: AbortSignal.timeout(4000) });
  } catch (e) { console.error('order alert failed', e); }
}

export async function listOrders(): Promise<Order[]> {
  const paths = (await listPaths('orders/')).slice(-200);
  const orders = await Promise.all(paths.map(p => readJSON<Order>(p)));
  return orders.filter((o): o is Order => !!o).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
