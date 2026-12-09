import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import './returns.css';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Returns · Egoist' };

export default async function Returns() {
  const { returnsPolicy } = await getSettings();
  if (!returnsPolicy) notFound();
  return (
    <main className="policy">
      <a href="/" className="back">← Back to the drop</a>
      <h1>Returns</h1>
      {returnsPolicy.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
    </main>
  );
}
