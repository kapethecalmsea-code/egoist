import { NextResponse } from 'next/server';
import { deliveryOptions } from '@/lib/orders';

export const dynamic = 'force-dynamic';

// Checkout step 1: check the delivery address and return live courier prices.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  try {
    const r = await deliveryOptions(body);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    const q = r.quote;
    return NextResponse.json({
      quoteId: q.id, address: q.receiver.formatted,
      couriers: q.couriers.map(c => ({ ...c, cheapest: c.courierId === q.cheapest, fastest: c.courierId === q.fastest })),
    });
  } catch (e) {
    console.error('delivery options failed', e);
    return NextResponse.json({ error: "We couldn't get delivery prices right now. Try again in a minute." }, { status: 502 });
  }
}
