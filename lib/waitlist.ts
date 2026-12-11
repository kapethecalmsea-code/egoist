import 'server-only';
import { createHash } from 'node:crypto';
import { createJSON, readJSON, updateJSON } from './storage';

// The waitlist: people who want a message when checkout opens or when the next drop lands.
// One small file; each WhatsApp number or email appears once.
export type WaitReason = 'soldout' | 'launch';
export type WaitEntry = { id: string; contact: string; kind: 'whatsapp' | 'email'; reason: WaitReason; at: string };
type Fail = { ok: false; status: number; error: string };

const FILE = 'waitlist.json';
const MAX = 5000;
const fail = (status: number, error: string): Fail => ({ ok: false, status, error });
const idOf = (contact: string) => createHash('sha256').update(`${process.env.GIVEAWAY_SALT || 'egoist'}|${contact}`).digest('hex').slice(0, 24);

/** A WhatsApp number (Nigerian 080…/+234…, or any +country number) or an email, tidied up. */
export function readContact(raw: unknown): { contact: string; kind: WaitEntry['kind'] } | null {
  const s = typeof raw === 'string' ? raw.trim().slice(0, 120) : '';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return { contact: s.toLowerCase(), kind: 'email' };
  if (!/^[\d\s()+-]+$/.test(s)) return null;
  const plus = s.startsWith('+');
  let d = s.replace(/\D/g, '');
  if (/^0[789]\d{9}$/.test(d)) d = '234' + d.slice(1);
  if (/^234[789]\d{9}$/.test(d) || (plus && /^\d{8,15}$/.test(d))) return { contact: '+' + d, kind: 'whatsapp' };
  return null;
}

export async function join(raw: unknown, reason: unknown, ipHash: string): Promise<{ ok: true; already: boolean } | Fail> {
  const c = readContact(raw);
  if (!c) return fail(400, 'Enter a WhatsApp number (like 0803 123 4567) or an email address.');
  const why: WaitReason = reason === 'launch' ? 'launch' : 'soldout';
  const id = idOf(c.contact);
  const list = (await readJSON<WaitEntry[]>(FILE)) ?? [];
  if (list.some(e => e.id === id)) return { ok: true, already: true };
  if (list.length >= MAX) return fail(503, 'The list is full right now. Follow us for the next drop.');

  // at most 5 new sign-ups per connection per day
  const day = new Date().toISOString().slice(0, 10);
  let slot = false;
  for (let n = 1; n <= 5 && !slot; n++) slot = await createJSON(`waitlist-ip/${day}/${ipHash}-${n}.json`, { id });
  if (!slot) return fail(429, 'Too many sign-ups from this connection today. Try again tomorrow.');

  let already = false;
  await updateJSON<WaitEntry[]>(FILE, cur => {
    const now = cur ?? [];
    if (now.some(e => e.id === id)) { already = true; return now; }
    return [...now, { id, ...c, reason: why, at: new Date().toISOString() }];
  });
  return { ok: true, already };
}

export async function listWaitlist(): Promise<WaitEntry[]> {
  return ((await readJSON<WaitEntry[]>(FILE)) ?? []).slice().sort((a, b) => b.at.localeCompare(a.at));
}

export async function removeFromWaitlist(id: string): Promise<boolean> {
  if (!/^[a-f0-9]{24}$/.test(id)) return false;
  let found = false;
  await updateJSON<WaitEntry[]>(FILE, cur => {
    const now = cur ?? [];
    found = now.some(e => e.id === id);
    return now.filter(e => e.id !== id);
  });
  return found;
}
