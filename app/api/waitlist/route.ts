import { NextResponse } from 'next/server';
import { join } from '@/lib/waitlist';
import { hashIp } from '@/lib/giveaway';
import { clientIp } from '@/lib/ip';

export const dynamic = 'force-dynamic';

// Join the waitlist from the store (sold out, or checkout not open yet).
export async function POST(req: Request) {
  const b = await req.json().catch(() => null) as { contact?: unknown; reason?: unknown; website?: unknown } | null;
  if (!b) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  if (typeof b.website === 'string' && b.website) return NextResponse.json({ ok: true, already: false });   // a bot filled the hidden field
  try {
    const r = await join(b.contact, b.reason, hashIp(await clientIp()));
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json(r, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('waitlist join failed', e);
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
