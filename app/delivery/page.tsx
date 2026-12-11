import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { DEFAULT_DELIVERY } from '@/lib/policies';
import PolicyPage from '../PolicyPage';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Delivery · Egoist' };

export default async function Delivery() {
  const { policies } = await getSettings();
  return <PolicyPage title="Delivery" text={policies.delivery || DEFAULT_DELIVERY} />;
}
