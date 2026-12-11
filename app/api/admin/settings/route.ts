import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/auth';
import { saveSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  let body: unknown = null;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request.' }, { status: 400 }); }
  try {
    const settings = await saveSettings(body);
    revalidatePath('/');          // the store shows the change on the next visit
    for (const path of ['/returns', '/delivery', '/privacy', '/checkout']) revalidatePath(path);
    return NextResponse.json({ ok: true, settings });
  } catch (e) {
    console.error('settings save failed', e);
    return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 500 });
  }
}
