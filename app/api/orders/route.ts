import { NextResponse } from 'next/server';
import { placeOrder } from '@/lib/orders';

export const dynamic = 'force-dynamic';

// Checkout step 2: create the order and return Flutterwave's payment page. Off until ORDERS_OPEN=true.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  try {
    const r = await placeOrder(body, new URL(req.url).origin);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ id: r.order.id, total: r.order.total, payUrl: r.payUrl }, { status: 201 });
  } catch (e) {
    console.error('order failed', e);
    return NextResponse.json({ error: "We couldn't start the payment. Please try again." }, { status: 502 });
  }
}
