import { NextResponse } from 'next/server';
import { claim, hashIp } from '@/lib/giveaway';
import { clientIp } from '@/lib/ip';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const result = await claim(hashIp(await clientIp()));
    return NextResponse.json(result, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('giveaway claim failed', e);
    return NextResponse.json({ status: 'error' }, { status: 500 });
  }
}
