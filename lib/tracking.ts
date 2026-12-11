import type { Order } from './orders';

// Turns courier statuses into plain words for the buyer, and works out how far along an order is.
const WORDS: [RegExp, string][] = [
  [/fail|attempt|return/i, 'Delivery attempt failed. We’ll contact you.'],
  [/deliver|complet/i, 'Delivered'],
  [/cancel/i, 'Courier booking cancelled. We’re rebooking it.'],
  [/out.?for/i, 'Out for delivery'],
  [/transit|dispatch|on.?the.?way|shipped/i, 'On the way'],
  [/picked/i, 'Picked up by the courier'],
  [/confirm|accept|assign/i, 'Courier confirmed'],
  [/pend|creat|book|label|schedul/i, 'Waiting for the courier to pick it up'],
];
export function courierWords(status: string): string {
  const hit = WORDS.find(([re]) => re.test(status));
  if (hit) return hit[1];
  const s = status.replace(/[_.-]+/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : 'Update from the courier';
}

/** 0 not paid, 1 paid, 2 courier booked, 3 on the way, 4 delivered */
export function stage(o: Order): 0 | 1 | 2 | 3 | 4 {
  if (o.status === 'delivered') return 4;
  if (o.status === 'paid') return 1;
  if (o.status !== 'booked') return 0;
  return /picked|transit|dispatch|out.?for|on.?the.?way|shipped|attempt/i.test(o.shipment?.status || '') ? 3 : 2;
}

/** When the order first reached each stage, where known. */
export function stageTimes(o: Order): Partial<Record<1 | 2 | 3 | 4, string>> {
  const h = o.shipment?.history ?? [];
  return {
    1: o.payment?.paidAt,
    2: o.shipment?.bookedAt,
    3: h.find(e => /picked|transit|dispatch|out.?for|on.?the.?way|shipped/i.test(e.status))?.at,
    4: o.status === 'delivered' ? (h.findLast(e => /deliver|complet/i.test(e.status))?.at ?? o.shipment?.updatedAt) : undefined,
  };
}
