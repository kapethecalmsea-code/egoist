import { NextResponse } from 'next/server';
import { placeOrder } from '@/lib/orders';

export const dynamic = 'force-dynamic';

// Switched off until checkout is built (ORDERS_OPEN=true turns it on). The checkout page will POST here.
export async function POST(req: Request) {
  let body: unknown = null;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request.' }, { status: 400 }); }
  try {
    const r = await placeOrder(body);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ id: r.order.id, total: r.order.total, discount: r.order.discount }, { status: 201 });
  } catch (e) {
    console.error('order failed', e);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
