'use client';
import { useEffect } from 'react';

/** Saves this order's page in the buyer's browser so the store can link back to it ("Your order"). */
export default function RememberOrder({ id, url: given }: { id: string; url?: string }) {
  useEffect(() => {
    try {
      const url = given || location.pathname + location.search;
      const list = (JSON.parse(localStorage.getItem('egoist-orders') || '[]') as { id: string; url: string; at: string }[]).filter(o => o && o.id !== id);
      localStorage.setItem('egoist-orders', JSON.stringify([{ id, url, at: new Date().toISOString() }, ...list].slice(0, 5)));
    } catch {}
  }, [id, given]);
  return null;
}
