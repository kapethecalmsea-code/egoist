import 'server-only';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createJSON, listPaths, readJSON, updateJSON, writeJSON } from './storage';
import { PRODUCTS, SIZES, naira, type Size } from './products';
import { getSettings, takeStock } from './settings';
import { check, redeem } from './giveaway';
import { alertOwner } from './push';
import { createPaymentLink, paymentsMode, verifyTransaction } from './flutterwave';
import { book, getQuote, quote as fetchQuote, pickupDate, shippingMode, ShipbubbleError, validateAddress } from './shipbubble';
import { sendReceipt, sendShipped } from './email';

// Orders: the buyer pays on Flutterwave, the payment is confirmed with Flutterwave directly (redirect and webhook,
// whichever arrives first), stock goes down, the owner's phone pings, the buyer gets a receipt. The owner books
// the courier from /admin; Shipbubble's webhooks keep the delivery status up to date.
// Ordering is off until ORDERS_OPEN=true.
export const ordersOpen = () => process.env.ORDERS_OPEN === 'true';

export type OrderLine = { id: string; name: string; size: Size; price: number };
export type Order = {
  id: string;
  /** Secret part of the buyer's order-page link, so nobody can open an order by guessing its number. */
  key: string;
  /** The site address the order was placed on, for links in messages and emails. */
  site: string;
  createdAt: string;
  status: 'pending_payment' | 'paid' | 'booked' | 'delivered' | 'cancelled';
  customer: { name: string; email: string; phone: string; address: string; city: string; state: string; note: string };
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  giveawayCode: string | null;
  delivery: { courierId: string; serviceCode: string; courier: string; eta: string; fee: number; quoteId: string; requestToken: string; receiverCode: number; address: string };
  total: number;
  payment: { mode: string; transactionId: string; amount: number; paidAt: string } | null;
  shipment: { id: string; status: string; trackingUrl: string; courier: string; bookedAt: string; updatedAt: string; history: { status: string; at: string }[] } | null;
  /** Things the owner must look at: two people paid for the last unit, or a free-tee code got used twice. */
  flags: string[];
};

type Fail = { ok: false; status: number; error: string };
const fail = (status: number, error: string): Fail => ({ ok: false, status, error });
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const path = (id: string) => `orders/${id}.json`;
export const validId = (id: string) => /^EG-[A-Z0-9]{6,12}-[A-F0-9]{4}$/.test(id);

export const NIGERIAN_STATES = ['Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT (Abuja)', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'];

type Customer = Order['customer'];
function readCustomer(b: Record<string, unknown>): Customer | Fail {
  const c: Customer = {
    name: str(b.name, 80), email: str(b.email, 120).toLowerCase(), phone: str(b.phone, 24),
    address: str(b.address, 200), city: str(b.city, 60), state: str(b.state, 30), note: str(b.note, 300),
  };
  if (c.name.length < 2) return fail(400, 'Please add your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return fail(400, 'Please add a valid email address. Your receipt and tracking link go there.');
  if (c.phone.replace(/\D/g, '').length < 10) return fail(400, 'Please add a phone number the courier can call.');
  if (c.address.length < 6) return fail(400, 'Please add your street address.');
  if (c.city.length < 2) return fail(400, 'Please add your city or area.');
  if (!NIGERIAN_STATES.includes(c.state)) return fail(400, 'Please choose your state.');
  return c;
}

function readLines(raw: unknown): OrderLine[] | Fail {
  const items = Array.isArray(raw) ? raw.slice(0, 11) : [];
  if (items.length === 0) return fail(400, 'Your bag is empty.');
  if (items.length > 10) return fail(400, 'Ten items at most per order.');
  const lines: OrderLine[] = [];
  for (const it of items as Array<Record<string, unknown>>) {
    const p = PRODUCTS[String(it?.id)];
    const size = String(it?.size) as Size;
    if (!p || !SIZES.includes(size)) return fail(400, 'Something in your bag is no longer available.');
    lines.push({ id: p.id, name: p.name, size, price: p.price });
  }
  return lines;
}

const countBySize = (lines: OrderLine[]) => lines.reduce((m, l) => ({ ...m, [l.size]: (m[l.size] ?? 0) + 1 }), {} as Partial<Record<Size, number>>);

async function stockProblem(lines: OrderLine[]): Promise<string | null> {
  const { stock } = await getSettings();
  for (const [size, n] of Object.entries(countBySize(lines)) as [Size, number][]) {
    const left = stock[size];
    if (left !== null && n > left) return left === 0 ? `Size ${size} is sold out.` : `Only ${left} left in size ${size}.`;
  }
  return null;
}

/** Step 1 of checkout: check the address with Shipbubble and get live delivery prices. */
export async function deliveryOptions(body: unknown) {
  if (!ordersOpen()) return fail(403, 'Checkout opens soon.');
  if (shippingMode() === 'off') return fail(503, 'Delivery is not set up yet.');
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const lines = readLines(b.items); if (!Array.isArray(lines)) return lines;
  const c = readCustomer(b); if ('ok' in c) return c;
  const settings = await getSettings();
  const { sender, categoryId, parcel } = settings.shipping;
  if (!sender) return fail(503, 'Delivery is not set up yet.');
  const problem = await stockProblem(lines); if (problem) return fail(409, problem);

  let addressCode: number, formatted: string;
  try {
    ({ addressCode, formatted } = await validateAddress({ name: c.name, email: c.email, phone: c.phone, address: `${c.address}, ${c.city}, ${c.state}, Nigeria` }));
  } catch (e) {
    console.error('address check failed', e);
    return fail(422, "We couldn't find that address. Add your area and a nearby landmark, then try again.");
  }
  const bySize = countBySize(lines);
  const q = await fetchQuote({
    senderCode: sender.addressCode,
    receiver: { name: c.name, email: c.email, phone: c.phone, address: c.address, formatted, addressCode },
    categoryId: categoryId ?? 98246239,
    items: (Object.entries(bySize) as [Size, number][]).map(([size, quantity]) => ({ name: PRODUCTS.tee.name, description: `T-shirt, size ${size}`, weightKg: parcel.weightKg, amount: PRODUCTS.tee.price, quantity })),
    box: { length: parcel.length, width: parcel.width, height: Math.round((parcel.height + (lines.length - 1) * 2) * 10) / 10 },
    pickupDate: pickupDate(),
  });
  if (q.couriers.length === 0) return fail(422, 'No courier delivers to that address right now. Check the address or try again later.');
  return { ok: true as const, quote: q };
}

/** Step 2: create the order and the Flutterwave payment page. Prices and delivery fee come from the server only. */
export async function placeOrder(body: unknown, origin: string): Promise<{ ok: true; order: Order; payUrl: string } | Fail> {
  if (!ordersOpen()) return fail(403, 'Checkout opens soon.');
  if (paymentsMode() === 'off') return fail(503, 'Payments are not set up yet.');
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const lines = readLines(b.items); if (!Array.isArray(lines)) return lines;
  const c = readCustomer(b); if ('ok' in c) return c;
  const problem = await stockProblem(lines); if (problem) return fail(409, problem);

  const q = await getQuote(str(b.quoteId, 40));
  if (!q) return fail(409, 'Delivery prices have expired. Get delivery options again.');
  const rate = q.couriers.find(r => r.courierId === str(b.courierId, 40) && r.serviceCode === str(b.serviceCode, 60));
  if (!rate) return fail(400, 'Choose a delivery option.');
  if (q.receiver.email !== c.email || q.receiver.address !== c.address) return fail(409, 'Your address changed. Get delivery options again.');

  const id = `EG-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;
  const subtotal = lines.reduce((t, l) => t + l.price, 0);
  let discount = 0, giveawayCode: string | null = null;
  if (typeof b.code === 'string' && b.code.trim()) {
    const v = await check(b.code);
    if (!v.ok) return fail(400, v.reason === 'used' ? 'That free-tee code has already been used.' : 'That free-tee code is not valid.');
    giveawayCode = v.code;
    discount = Math.min(...lines.map(l => l.price));   // one tee free; delivery is still paid
  }
  const order: Order = {
    id, key: randomBytes(12).toString('base64url'), site: origin,
    createdAt: new Date().toISOString(), status: 'pending_payment', customer: c, lines, subtotal, discount, giveawayCode,
    delivery: { courierId: rate.courierId, serviceCode: rate.serviceCode, courier: rate.name, eta: rate.eta, fee: rate.price, quoteId: q.id, requestToken: q.requestToken, receiverCode: q.receiver.addressCode, address: q.receiver.formatted },
    total: subtotal - discount + rate.price, payment: null, shipment: null, flags: [],
  };
  await writeJSON(path(id), order);
  const payUrl = await createPaymentLink({ txRef: id, amount: order.total, email: c.email, name: c.name, phone: c.phone, redirectUrl: `${origin}/checkout/complete`, origin });
  return { ok: true, order, payUrl };
}

export async function getOrder(id: string) {
  return validId(id) ? readJSON<Order>(path(id)) : null;
}

/** The buyer's private order page. */
export const orderUrl = (o: Pick<Order, 'id' | 'key' | 'site'>) => `${o.site}/order/${o.id}?k=${o.key}`;

/** An order for the buyer's page: only with the right key. */
export async function getOrderForBuyer(id: string, key: string) {
  const o = await getOrder(id);
  if (!o?.key || !key) return null;
  const a = Buffer.from(o.key), b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b) ? o : null;
}

/**
 * Confirms a payment with Flutterwave and, the first time only, marks the order paid, takes stock,
 * uses up the free-tee code, pings the owner and emails the receipt. Safe to call many times.
 */
export async function confirmPayment(txRef: string, transactionId: string): Promise<{ ok: boolean; order: Order | null; reason?: string }> {
  const order = await getOrder(txRef);
  if (!order) return { ok: false, order: null, reason: 'not_found' };
  if (order.status !== 'pending_payment') return { ok: true, order };
  const v = await verifyTransaction(transactionId);
  if (!v.ok) return { ok: false, order, reason: v.status };
  if (v.txRef !== order.id || v.currency !== 'NGN' || v.amount < order.total) {
    console.error('payment mismatch', { order: order.id, v });
    await alertOwner({ title: 'Payment needs checking', body: `Order ${order.id}: Flutterwave reported ${v.currency} ${v.amount}, order total ${naira(order.total)}.`, url: '/admin', tag: order.id });
    return { ok: false, order, reason: 'mismatch' };
  }
  // only one caller gets past this line for a given order
  if (!(await createJSON(`payments/${order.id}.json`, { transactionId: v.id, at: new Date().toISOString() }))) {
    return { ok: true, order: await getOrder(order.id) };
  }
  const flags: string[] = [];
  const short = await takeStock(countBySize(order.lines));
  if (short.length) flags.push(`Oversold: not enough stock in ${short.join(', ')} when this was paid`);
  if (order.giveawayCode && !(await redeem(order.giveawayCode, order.id))) flags.push(`Free-tee code ${order.giveawayCode} was already used by another order`);

  const paid = await updateJSON<Order>(path(order.id), cur => ({
    ...(cur ?? order), status: 'paid', flags: [...(cur?.flags ?? []), ...flags],
    payment: { mode: paymentsMode(), transactionId: v.id, amount: v.amount, paidAt: new Date().toISOString() },
  }));
  await alertOwner({
    title: `New order · ${naira(paid.total)}`,
    body: `${paid.lines.map(l => `${l.name} (${l.size})`).join(', ')} · ${paid.customer.name}, ${paid.customer.city}${flags.length ? ' · CHECK: ' + flags.join('; ') : ''}`,
    url: '/admin', tag: paid.id,
  });
  await sendReceipt({ to: paid.customer.email, name: paid.customer.name, orderId: paid.id, link: orderUrl(paid), lines: paid.lines, discount: paid.discount, delivery: paid.delivery.fee, courier: paid.delivery.courier, eta: paid.delivery.eta, total: paid.total });
  await webhookNotify(paid);
  return { ok: true, order: paid };
}

/** Books the courier the buyer chose (from /admin). Gets fresh prices if the original ones have expired. */
export async function bookDelivery(id: string): Promise<{ ok: true; order: Order; emailed: boolean } | Fail> {
  const order = await getOrder(id);
  if (!order) return fail(404, 'Order not found.');
  if (order.status !== 'paid') return fail(409, order.shipment ? 'Delivery is already booked.' : 'Only paid orders can be booked.');
  const settings = await getSettings();
  let { requestToken, courierId, serviceCode } = order.delivery;
  let booked;
  try {
    booked = await book({ requestToken, courierId, serviceCode });
  } catch (e) {
    if (!(e instanceof ShipbubbleError) || !settings.shipping.sender) throw e;
    // the price request has expired: ask again and book the same courier if it still serves this address
    const q = await fetchQuote({
      senderCode: settings.shipping.sender.addressCode,
      receiver: { name: order.customer.name, email: order.customer.email, phone: order.customer.phone, address: order.customer.address, formatted: order.delivery.address, addressCode: order.delivery.receiverCode },
      categoryId: settings.shipping.categoryId ?? 98246239,
      items: (Object.entries(countBySize(order.lines)) as [Size, number][]).map(([size, quantity]) => ({ name: PRODUCTS.tee.name, description: `T-shirt, size ${size}`, weightKg: settings.shipping.parcel.weightKg, amount: PRODUCTS.tee.price, quantity })),
      box: { length: settings.shipping.parcel.length, width: settings.shipping.parcel.width, height: settings.shipping.parcel.height + (order.lines.length - 1) * 2 },
      pickupDate: pickupDate(),
    });
    const same = q.couriers.find(c => c.courierId === courierId);
    if (!same) return fail(409, `${order.delivery.courier} no longer serves this address. Book another courier in your Shipbubble dashboard.`);
    ({ requestToken, serviceCode } = { requestToken: q.requestToken, serviceCode: same.serviceCode });
    booked = await book({ requestToken, courierId, serviceCode });
  }
  const now = new Date().toISOString();
  await writeJSON(`shipments/${booked.shipmentId}.json`, { orderId: order.id });
  const updated = await updateJSON<Order>(path(order.id), cur => ({
    ...(cur ?? order), status: 'booked',
    shipment: { id: booked.shipmentId, status: booked.status, trackingUrl: booked.trackingUrl, courier: booked.courier || order.delivery.courier, bookedAt: now, updatedAt: now, history: [{ status: booked.status, at: now }] },
  }));
  const emailed = await sendShipped({ to: updated.customer.email, name: updated.customer.name, orderId: updated.id, link: orderUrl(updated), courier: updated.shipment!.courier, trackingUrl: updated.shipment!.trackingUrl });
  return { ok: true, order: updated, emailed };
}

/** A delivery update from Shipbubble. */
export async function applyShipmentUpdate(e: { order_id?: string; status?: string; tracking_url?: string; event?: string }) {
  const shipmentId = String(e.order_id || '');
  const link = shipmentId && await readJSON<{ orderId: string }>(`shipments/${shipmentId}.json`);
  if (!link) return false;
  const status = String(e.status || e.event || '').slice(0, 60);
  const now = new Date().toISOString();
  const delivered = /deliver|complet/i.test(status) && !/fail|attempt/i.test(status);
  const cancelled = /cancel/i.test(status) || e.event === 'shipment.cancelled';
  const updated = await updateJSON<Order>(path(link.orderId), cur => {
    if (!cur || !cur.shipment) throw new Error('order or shipment missing');
    return {
      ...cur,
      status: delivered ? 'delivered' : cancelled ? 'paid' : cur.status,
      flags: cancelled ? [...cur.flags, `Courier booking ${cur.shipment.id} was cancelled: book again`] : cur.flags,
      shipment: { ...cur.shipment, status, trackingUrl: e.tracking_url || cur.shipment.trackingUrl, updatedAt: now, history: [...cur.shipment.history, { status, at: now }].slice(-30) },
    };
  });
  if (delivered) await alertOwner({ title: 'Delivered', body: `Order ${updated.id} reached ${updated.customer.name}.`, url: '/admin', tag: updated.id + '-d' });
  if (cancelled) await alertOwner({ title: 'Courier booking cancelled', body: `Order ${updated.id} needs a new courier booking.`, url: '/admin', tag: updated.id + '-c' });
  return true;
}

/** Optional: ORDER_WEBHOOK_URL gets a JSON POST for every paid order (Slack, Discord, Make, Zapier…). */
async function webhookNotify(order: Order) {
  const url = process.env.ORDER_WEBHOOK_URL;
  if (!url) return;
  const text = `New Egoist order ${order.id}: ${order.lines.map(l => `${l.name} (${l.size})`).join(', ')}, ${naira(order.total)}, ${order.customer.name}, ${order.customer.phone}`;
  try {
    await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, content: text, order }), signal: AbortSignal.timeout(4000) });
  } catch (e) { console.error('order webhook failed', e); }
}

export async function listOrders(): Promise<Order[]> {
  const paths = (await listPaths('orders/')).slice(-300);
  const orders = await Promise.all(paths.map(p => readJSON<Order>(p)));
  return orders.filter((o): o is Order => !!o && Array.isArray(o.lines)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
