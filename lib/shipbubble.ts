import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { mockMode } from './mock';
import { readJSON, writeJSON } from './storage';

// Shipbubble: one connection to many Nigerian couriers. Live delivery prices at checkout,
// booking from /admin, and tracking updates by webhook.
// SHIPBUBBLE_API_KEY: sb_sandbox_… while testing, sb_prod_… for real deliveries.
const API = 'https://api.shipbubble.com/v1';
const key = () => process.env.SHIPBUBBLE_API_KEY || '';

export type ShippingMode = 'off' | 'mock' | 'test' | 'live';
export const shippingMode = (): ShippingMode => mockMode() ? 'mock' : !key() ? 'off' : key().startsWith('sb_sandbox') ? 'test' : 'live';

async function sb<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${key()}`, 'content-type': 'application/json', ...(init?.headers || {}) },
    signal: AbortSignal.timeout(20000),
    cache: 'no-store',
  });
  const j = await r.json().catch(() => null) as { status?: string; message?: string; errors?: string[]; data?: unknown } | null;
  if (!r.ok || j?.status !== 'success') {
    const detail = [j?.message, ...(Array.isArray(j?.errors) ? j!.errors : [])].filter(Boolean).join(' ');
    throw new ShipbubbleError(detail || r.statusText || 'request failed', r.status);
  }
  return j.data as T;
}
export class ShipbubbleError extends Error {
  constructor(message: string, public status: number) { super(`Shipbubble: ${message}`); }
}

export type Party = { name: string; email: string; phone: string; address: string };
export type ValidAddress = { addressCode: number; formatted: string };

/** Checks an address exists and returns Shipbubble's code for it. */
export async function validateAddress(p: Party): Promise<ValidAddress> {
  if (shippingMode() === 'mock') {
    if (p.address.trim().length < 8) throw new ShipbubbleError('Address not found', 422);
    return { addressCode: Number.parseInt(randomBytes(3).toString('hex'), 16), formatted: p.address };
  }
  const d = await sb<{ address_code: number; formatted_address: string }>('/shipping/address/validate', { method: 'POST', body: JSON.stringify(p) });
  return { addressCode: d.address_code, formatted: d.formatted_address };
}

/** Shipbubble's package category for clothing. */
export async function fashionCategoryId(): Promise<number | null> {
  if (shippingMode() === 'mock') return 98246239;
  const list = await sb<{ category_id: number; category: string }[]>('/shipping/labels/categories');
  return (list.find(c => /fashion|cloth|apparel|wear/i.test(c.category)) ?? null)?.category_id ?? null;
}

export type Rate = { courierId: string; serviceCode: string; name: string; image: string; price: number; eta: string; pickupEta: string };
export type Quote = { id: string; requestToken: string; couriers: Rate[]; cheapest: string | null; fastest: string | null; receiver: Party & { formatted: string; addressCode: number }; createdAt: string };

type RawRate = { courier_id: string | number; service_code: string; courier_name: string; courier_image?: string; rate_card_amount?: number; total: number; delivery_eta?: string; pickup_eta?: string };

/** Live prices from the couriers for this parcel. Saved server-side so the price can't be changed by the browser. */
export async function quote(o: {
  senderCode: number; receiver: Party & { formatted: string; addressCode: number }; categoryId: number;
  items: { name: string; description: string; weightKg: number; amount: number; quantity: number }[];
  box: { length: number; width: number; height: number }; pickupDate: string;
}): Promise<Quote> {
  let requestToken: string, raw: RawRate[], cheapest: RawRate | null = null, fastest: RawRate | null = null;
  if (shippingMode() === 'mock') {
    requestToken = 'mock-' + randomBytes(6).toString('hex');
    raw = [
      { courier_id: 'mock-a', service_code: 'standard', courier_name: 'Test Courier A', total: 2850, delivery_eta: 'Within 2–3 working days', pickup_eta: 'Tomorrow' },
      { courier_id: 'mock-b', service_code: 'express', courier_name: 'Test Courier B', total: 4200, delivery_eta: 'Next working day', pickup_eta: 'Tomorrow' },
      { courier_id: 'mock-c', service_code: 'economy', courier_name: 'Test Courier C', total: 2400, delivery_eta: 'Within 3–5 working days', pickup_eta: 'Within 2 days' },
    ];
    cheapest = raw[2]; fastest = raw[1];
  } else {
    const d = await sb<{ request_token: string; couriers: RawRate[]; cheapest_courier?: RawRate; fastest_courier?: RawRate }>('/shipping/fetch_rates', {
      method: 'POST',
      body: JSON.stringify({
        sender_address_code: o.senderCode,
        reciever_address_code: o.receiver.addressCode,   // sic: Shipbubble spells it this way
        pickup_date: o.pickupDate,
        category_id: o.categoryId,
        package_items: o.items.map(i => ({ name: i.name, description: i.description, unit_weight: String(i.weightKg), unit_amount: String(i.amount), quantity: String(i.quantity) })),
        package_dimension: o.box,
      }),
    });
    requestToken = d.request_token; raw = d.couriers || []; cheapest = d.cheapest_courier ?? null; fastest = d.fastest_courier ?? null;
  }
  const couriers: Rate[] = raw.map(c => ({
    courierId: String(c.courier_id), serviceCode: String(c.service_code), name: c.courier_name, image: c.courier_image || '',
    price: Math.round(Number(c.rate_card_amount ?? c.total)), eta: c.delivery_eta || '', pickupEta: c.pickup_eta || '',
  })).filter(c => c.price > 0).sort((a, b) => a.price - b.price);
  const q: Quote = {
    id: randomBytes(9).toString('base64url'), requestToken, couriers,
    cheapest: cheapest ? String(cheapest.courier_id) : couriers[0]?.courierId ?? null,
    fastest: fastest ? String(fastest.courier_id) : null,
    receiver: o.receiver, createdAt: new Date().toISOString(),
  };
  await writeJSON(`quotes/${q.id}.json`, q);
  return q;
}

export async function getQuote(id: string): Promise<Quote | null> {
  if (!/^[A-Za-z0-9_-]{8,20}$/.test(id)) return null;
  const q = await readJSON<Quote>(`quotes/${id}.json`);
  if (!q) return null;
  // Shipbubble's request token lasts 7 days; we refuse to charge on a quote older than 2 so prices stay current
  return Date.now() - Date.parse(q.createdAt) < 2 * 864e5 ? q : null;
}

export type Booked = { shipmentId: string; status: string; trackingUrl: string; fee: number; courier: string };

/** Books the courier chosen at checkout. Paid from the Shipbubble wallet. */
export async function book(o: { requestToken: string; courierId: string; serviceCode: string }): Promise<Booked> {
  if (shippingMode() === 'mock') {
    const id = 'SB-MOCK' + randomBytes(4).toString('hex').toUpperCase();
    return { shipmentId: id, status: 'pending', trackingUrl: `https://example.com/track/${id}`, fee: 0, courier: 'Test courier' };
  }
  const d = await sb<{ order_id: string; status: string; tracking_url: string; payment?: { shipping_fee?: number }; courier?: { name?: string } }>('/shipping/labels', {
    method: 'POST',
    body: JSON.stringify({ request_token: o.requestToken, courier_id: o.courierId, service_code: o.serviceCode }),
  });
  return { shipmentId: d.order_id, status: d.status, trackingUrl: d.tracking_url, fee: Number(d.payment?.shipping_fee ?? 0), courier: d.courier?.name || '' };
}

/** Shipbubble signs each webhook with HMAC-SHA512 of the raw body, keyed with the API key, in x-ship-signature. */
export function webhookAuthentic(rawBody: string, header: string | null): boolean {
  if (!key() || !header) return false;
  const mac = createHmac('sha512', key()).update(rawBody);
  const digest = mac.digest();
  for (const expected of [digest.toString('hex'), digest.toString('base64')]) {
    const a = Buffer.from(header.trim()), b = Buffer.from(expected);
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  return false;
}

/** Tomorrow's date in Lagos, as Shipbubble wants it (yyyy-mm-dd). */
export function pickupDate(): string {
  const lagos = new Date(Date.now() + 3600e3);   // Africa/Lagos is UTC+1 all year
  lagos.setUTCDate(lagos.getUTCDate() + 1);
  return lagos.toISOString().slice(0, 10);
}
