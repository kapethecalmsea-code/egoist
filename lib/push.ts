import 'server-only';
import { createHash } from 'node:crypto';
import webpush, { type PushSubscription } from 'web-push';
import { listPaths, readJSON, writeJSON } from './storage';
import { del } from '@vercel/blob';
import { promises as fs } from 'node:fs';
import path from 'node:path';

// Phone alerts for the owner, like the Shopify app: the owner page (/admin) is saved to the home screen,
// "Turn on order alerts" registers the phone, and every new order (and giveaway find) pings it.
// Uses standard web push, so there is no extra app or service to pay for.
// Needs VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (generated once) on Vercel.

export const pushReady = () => Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
export const publicKey = () => process.env.VAPID_PUBLIC_KEY || '';

let configured = false;
function setup() {
  if (configured || !pushReady()) return pushReady();
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:owner@egoist.invalid', process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  configured = true;
  return true;
}

type Saved = { sub: PushSubscription; device: string; addedAt: string };
const keyFor = (endpoint: string) => `push/${createHash('sha256').update(endpoint).digest('hex').slice(0, 32)}.json`;

export function validSubscription(s: unknown): s is PushSubscription {
  const x = s as PushSubscription;
  return !!x && typeof x.endpoint === 'string' && /^https:\/\//.test(x.endpoint) && x.endpoint.length < 1000
    && typeof x.keys?.p256dh === 'string' && typeof x.keys?.auth === 'string';
}

export async function addDevice(sub: PushSubscription, device: string) {
  await writeJSON(keyFor(sub.endpoint), { sub, device: device.slice(0, 80), addedAt: new Date().toISOString() } satisfies Saved);
}

export async function removeDevice(endpoint: string) {
  const p = keyFor(endpoint);
  if (process.env.BLOB_READ_WRITE_TOKEN) { try { await del(p); } catch {} }
  else { try { await fs.unlink(path.join(process.cwd(), '.data', p)); } catch {} }
}

export async function deviceCount() {
  return (await listPaths('push/')).length;
}

export async function isRegistered(endpoint: string) {
  return !!(await readJSON(keyFor(endpoint)));
}

/** Sends to every registered phone. Never throws: an alert failing must not fail an order. */
export async function alertOwner(n: { title: string; body: string; url?: string; tag?: string }) {
  try {
    if (!setup()) return { sent: 0, failed: 0 };
    const saved = (await Promise.all((await listPaths('push/')).map(p => readJSON<Saved>(p)))).filter((s): s is Saved => !!s);
    const payload = JSON.stringify({ title: n.title, body: n.body, url: n.url || '/admin', tag: n.tag });
    let sent = 0, failed = 0;
    await Promise.all(saved.map(async s => {
      try { await webpush.sendNotification(s.sub, payload, { TTL: 60 * 60 * 24, urgency: 'high' }); sent++; }
      catch (e) {
        failed++;
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await removeDevice(s.sub.endpoint);   // the phone turned alerts off or uninstalled
        else console.error('push failed', code, (e as Error).message);
      }
    }));
    return { sent, failed };
  } catch (e) {
    console.error('alertOwner failed', e);
    return { sent: 0, failed: 0 };
  }
}
