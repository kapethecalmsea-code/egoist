import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { bookDelivery } from '@/lib/orders';

export const dynamic = 'force-dynamic';

// "Book delivery" on /admin: books the courier the buyer chose, paid from the Shipbubble wallet.
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  const b = await req.json().catch(() => ({})) as { orderId?: string };
  try {
    const r = await bookDelivery(String(b.orderId || ''));
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ ok: true, order: r.order, emailed: r.emailed });
  } catch (e) {
    console.error('booking failed', e);
    const msg = (e as Error).message || '';
    return NextResponse.json({ error: /wallet|balance|insufficient|fund/i.test(msg) ? 'Your Shipbubble wallet is too low. Top it up and try again.' : `Booking failed. ${msg}` }, { status: 502 });
  }
}
