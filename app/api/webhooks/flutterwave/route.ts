import { NextResponse } from 'next/server';
import { webhookAuthentic } from '@/lib/flutterwave';
import { confirmPayment } from '@/lib/orders';

export const dynamic = 'force-dynamic';

// Flutterwave calls this when a payment completes, even if the buyer closed the page before coming back.
// Set the URL https://<site>/api/webhooks/flutterwave and the same secret hash as FLW_SECRET_HASH in Flutterwave.
export async function POST(req: Request) {
  if (!webhookAuthentic(req.headers.get('verif-hash'))) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  const body = await req.json().catch(() => null) as { event?: string; data?: { id?: number | string; tx_ref?: string; status?: string } } | null;
  const d = body?.data;
  if (!d?.tx_ref || !d.id) return NextResponse.json({ ok: true, ignored: true });
  try {
    // the webhook body is only a hint: confirmPayment asks Flutterwave directly before changing anything
    const r = await confirmPayment(String(d.tx_ref), String(d.id));
    return NextResponse.json({ ok: true, confirmed: r.ok });
  } catch (e) {
    console.error('flutterwave webhook failed', e);
    return NextResponse.json({ error: 'try again' }, { status: 500 });   // Flutterwave retries
  }
}
