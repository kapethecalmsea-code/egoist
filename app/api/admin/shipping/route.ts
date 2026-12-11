import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/auth';
import { fashionCategoryId, shippingMode, validateAddress } from '@/lib/shipbubble';
import { setSender } from '@/lib/settings';

export const dynamic = 'force-dynamic';
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Saves the pickup address couriers collect from, after Shipbubble confirms it exists.
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  if (shippingMode() === 'off') return NextResponse.json({ error: 'Add your Shipbubble API key on Vercel first (SHIPBUBBLE_API_KEY).' }, { status: 503 });
  const b = await req.json().catch(() => ({})) as Record<string, unknown>;
  const p = { name: str(b.name, 80), email: str(b.email, 120), phone: str(b.phone, 24), address: str(b.address, 300) };
  if (p.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) || p.phone.replace(/\D/g, '').length < 10 || p.address.length < 8) {
    return NextResponse.json({ error: 'Fill in name, email, phone and the full pickup address (street, area, city, state).' }, { status: 400 });
  }
  try {
    const v = await validateAddress(p);
    const categoryId = await fashionCategoryId().catch(() => null);
    const s = await setSender({ ...p, formatted: v.formatted, addressCode: v.addressCode }, categoryId);
    revalidatePath('/checkout');
    return NextResponse.json({ ok: true, sender: s.shipping.sender });
  } catch (e) {
    console.error('pickup address failed', e);
    return NextResponse.json({ error: "Shipbubble couldn't find that address. Add the area, city and state, and check the spelling." }, { status: 422 });
  }
}
