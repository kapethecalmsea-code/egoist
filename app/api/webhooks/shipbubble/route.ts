import { NextResponse } from 'next/server';
import { webhookAuthentic } from '@/lib/shipbubble';
import { applyShipmentUpdate } from '@/lib/orders';

export const dynamic = 'force-dynamic';

// Shipbubble delivery updates. Set https://<site>/api/webhooks/shipbubble as the webhook URL in Shipbubble.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!webhookAuthentic(raw, req.headers.get('x-ship-signature'))) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  let body: Record<string, unknown> | null = null;
  try { body = JSON.parse(raw); } catch {}
  if (!body || typeof body.event !== 'string' || !body.event.startsWith('shipment.')) return NextResponse.json({ ok: true, ignored: true });
  try {
    const known = await applyShipmentUpdate(body as { order_id?: string; status?: string; tracking_url?: string; event?: string });
    return NextResponse.json({ ok: true, known });
  } catch (e) {
    console.error('shipbubble webhook failed', e);
    return NextResponse.json({ ok: false }, { status: 500 });   // Shipbubble retries
  }
}
