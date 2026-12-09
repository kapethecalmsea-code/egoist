import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { addDevice, alertOwner, deviceCount, isRegistered, pushReady, removeDevice, validSubscription } from '@/lib/push';

export const dynamic = 'force-dynamic';

const denied = () => NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });

/** Register this phone for alerts, or send a test alert ({ test: true }). */
export async function POST(req: Request) {
  if (!(await isAdmin())) return denied();
  if (!pushReady()) return NextResponse.json({ error: 'Alerts are not set up on the server yet.' }, { status: 503 });
  const body = await req.json().catch(() => null) as { subscription?: unknown; device?: string; test?: boolean } | null;
  if (body?.test) {
    const r = await alertOwner({ title: 'Egoist: test alert', body: 'Order alerts are working on this phone.', url: '/admin', tag: 'test' });
    return NextResponse.json({ ...r, devices: await deviceCount() });
  }
  if (!validSubscription(body?.subscription)) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  await addDevice(body.subscription, String(body.device || 'Phone'));
  return NextResponse.json({ ok: true, devices: await deviceCount() });
}

/** Is this phone registered? ?endpoint=… */
export async function GET(req: Request) {
  if (!(await isAdmin())) return denied();
  const endpoint = new URL(req.url).searchParams.get('endpoint') || '';
  return NextResponse.json({ registered: endpoint ? await isRegistered(endpoint) : false, devices: await deviceCount() });
}

/** Stop alerts on this phone. */
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return denied();
  const body = await req.json().catch(() => null) as { endpoint?: string } | null;
  if (body?.endpoint) await removeDevice(body.endpoint);
  return NextResponse.json({ ok: true, devices: await deviceCount() });
}
