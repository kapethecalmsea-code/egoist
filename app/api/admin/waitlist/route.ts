import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { removeFromWaitlist } from '@/lib/waitlist';

export const dynamic = 'force-dynamic';

// Remove someone from the waitlist (they asked to be taken off).
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  const b = await req.json().catch(() => null) as { id?: unknown } | null;
  try {
    const ok = await removeFromWaitlist(String(b?.id ?? ''));
    return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
  } catch (e) {
    console.error('waitlist remove failed', e);
    return NextResponse.json({ error: 'Could not remove. Try again.' }, { status: 500 });
  }
}
