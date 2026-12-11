import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { mockMode } from './mock';

// Flutterwave Standard (v3): the buyer pays on Flutterwave's own page, card details never touch this site.
// FLW_SECRET_KEY: test key (FLWSECK_TEST-…) while testing, live key (FLWSECK-…) to take real money.
// FLW_SECRET_HASH: any long random text, set both here and in Flutterwave → Settings → Webhooks.
const API = 'https://api.flutterwave.com/v3';
const key = () => process.env.FLW_SECRET_KEY || '';

export type PaymentsMode = 'off' | 'mock' | 'test' | 'live';
export const paymentsMode = (): PaymentsMode => mockMode() ? 'mock' : !key() ? 'off' : /TEST/i.test(key()) ? 'test' : 'live';

async function flw<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${key()}`, 'content-type': 'application/json', ...(init?.headers || {}) },
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  });
  const j = await r.json().catch(() => null) as { status?: string; message?: string; data?: unknown } | null;
  if (!r.ok || j?.status !== 'success') throw new Error(`Flutterwave: ${j?.message || r.statusText || 'request failed'}`);
  return j.data as T;
}

/** Returns the URL of Flutterwave's payment page for this order. */
export async function createPaymentLink(o: { txRef: string; amount: number; email: string; name: string; phone: string; redirectUrl: string; origin: string }): Promise<string> {
  if (paymentsMode() === 'mock') {
    const q = new URLSearchParams({ tx_ref: o.txRef, amount: String(o.amount), redirect: o.redirectUrl });
    return `${o.origin}/api/mock/pay?${q}`;
  }
  const data = await flw<{ link: string }>('/payments', {
    method: 'POST',
    body: JSON.stringify({
      tx_ref: o.txRef,
      amount: String(o.amount),
      currency: 'NGN',
      redirect_url: o.redirectUrl,
      customer: { email: o.email, name: o.name, phonenumber: o.phone },
      customizations: { title: 'Egoist', description: `Order ${o.txRef}`, logo: `${o.origin}/icon.png` },
    }),
  });
  return data.link;
}

export type Verified = { ok: boolean; status: string; txRef: string; amount: number; currency: string; id: string };

/** Asks Flutterwave directly whether a transaction really succeeded. Never trust the redirect alone. */
export async function verifyTransaction(transactionId: string): Promise<Verified> {
  if (paymentsMode() === 'mock') {
    const m = /^mock-(.+)-(\d+)$/.exec(transactionId);
    return m ? { ok: true, status: 'successful', txRef: m[1], amount: Number(m[2]), currency: 'NGN', id: transactionId }
      : { ok: false, status: 'failed', txRef: '', amount: 0, currency: 'NGN', id: transactionId };
  }
  if (!/^\d{1,20}$/.test(transactionId)) return { ok: false, status: 'invalid', txRef: '', amount: 0, currency: '', id: transactionId };
  const d = await flw<{ id: number; tx_ref: string; amount: number; charged_amount: number; currency: string; status: string }>(`/transactions/${transactionId}/verify`);
  return { ok: d.status === 'successful', status: d.status, txRef: d.tx_ref, amount: Number(d.amount), currency: d.currency, id: String(d.id) };
}

/** Looks a payment up by our order number, for when the buyer comes back without a transaction id. */
export async function findTransactionId(txRef: string): Promise<string | null> {
  if (paymentsMode() === 'mock') return null;
  try {
    const d = await flw<{ id: number }>(`/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`);
    return d?.id ? String(d.id) : null;
  } catch { return null; }
}

/** Flutterwave sends the secret hash back in the verif-hash header. */
export function webhookAuthentic(header: string | null): boolean {
  const secret = process.env.FLW_SECRET_HASH || '';
  if (!secret || !header) return false;
  const a = Buffer.from(header), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
