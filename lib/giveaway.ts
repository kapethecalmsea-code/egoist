import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { createJSON, readJSON, writeJSON, listPaths } from './storage';
import { alertOwner } from './push';

// Hidden giveaway: double-tap the header crest. Codes come only from here.
// - At most GIVEAWAY_LIMIT codes ever (default 2). Each is a numbered slot that can be created once.
// - One per connection (IP, stored only as a salted hash).
// - Each code can be redeemed once, at checkout.
export const LIMIT = Math.max(0, Number.parseInt(process.env.GIVEAWAY_LIMIT ?? '2', 10) || 0);

type CodeRecord = { code: string; slot: number; claimedAt: string };
export type ClaimResult =
  | { status: 'won'; code: string; claimedAt: string }
  | { status: 'gone'; limit: number }
  | { status: 'already' };

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O or 1/I mix-ups
function newCode() {
  const b = randomBytes(8);
  const c = [...b].map(x => ALPHABET[x % ALPHABET.length]).join('');
  return `EGO-${c.slice(0, 4)}-${c.slice(4)}`;
}
export const normalise = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^EGO/, '').replace(/^(.{4})(.{4})$/, 'EGO-$1-$2');

export function hashIp(ip: string) {
  const salt = process.env.GIVEAWAY_SALT || process.env.ADMIN_PASSWORD || 'egoist';
  return createHash('sha256').update(salt + '|' + ip).digest('hex').slice(0, 32);
}

async function slotsTaken() {
  return (await listPaths('giveaway/slots/')).length;
}

export async function claim(ipHash: string): Promise<ClaimResult> {
  if ((await slotsTaken()) >= LIMIT) return { status: 'gone', limit: LIMIT };
  if (!(await createJSON(`giveaway/ip/${ipHash}.json`, { at: new Date().toISOString() }))) return { status: 'already' };
  for (let slot = 1; slot <= LIMIT; slot++) {
    const rec: CodeRecord = { code: newCode(), slot, claimedAt: new Date().toISOString() };
    if (await createJSON(`giveaway/slots/${slot}.json`, rec)) {
      await writeJSON(`giveaway/codes/${rec.code}.json`, rec);
      await alertOwner({ title: 'Giveaway found', body: `Someone found free tee ${slot} of ${LIMIT}. Code ${rec.code}.`, url: '/admin', tag: rec.code });
      return { status: 'won', code: rec.code, claimedAt: rec.claimedAt };
    }
  }
  return { status: 'gone', limit: LIMIT };
}

export type CodeCheck = { ok: true; code: string } | { ok: false; reason: 'unknown' | 'used' };

export async function check(raw: string): Promise<CodeCheck> {
  const code = normalise(raw);
  if (!/^EGO-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return { ok: false, reason: 'unknown' };
  if (!(await readJSON<CodeRecord>(`giveaway/codes/${code}.json`))) return { ok: false, reason: 'unknown' };
  if (await readJSON(`giveaway/redeemed/${code}.json`)) return { ok: false, reason: 'used' };
  return { ok: true, code };
}

/** Marks a code used. Only one caller can ever succeed for a given code. */
export async function redeem(code: string, orderId: string): Promise<boolean> {
  return createJSON(`giveaway/redeemed/${normalise(code)}.json`, { orderId, at: new Date().toISOString() });
}

/** For the owner page. */
export async function overview() {
  const slots = await Promise.all((await listPaths('giveaway/slots/')).map(p => readJSON<CodeRecord>(p)));
  const rows = await Promise.all(slots.filter((s): s is CodeRecord => !!s).map(async s => ({
    ...s, redeemed: await readJSON<{ orderId: string; at: string }>(`giveaway/redeemed/${s.code}.json`),
  })));
  return { limit: LIMIT, codes: rows.sort((a, b) => a.slot - b.slot) };
}
