import { NextResponse } from 'next/server';
import { adminEnabled, endSession, passwordMatches, startSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!adminEnabled()) return NextResponse.json({ error: 'Set ADMIN_PASSWORD (8+ characters) on Vercel first.' }, { status: 503 });
  let pw: unknown = null;
  try { pw = (await req.json())?.password; } catch {}
  if (!passwordMatches(pw)) {
    await new Promise(r => setTimeout(r, 800));   // slows down guessing
    return NextResponse.json({ error: 'Wrong password.' }, { status: 401 });
  }
  await startSession();
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await endSession();
  return NextResponse.json({ ok: true });
}
