import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { DEFAULT_RETURNS } from '@/lib/policies';
import PolicyPage from '../PolicyPage';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Returns · Egoist' };

export default async function Returns() {
  const { returnsPolicy } = await getSettings();
  return <PolicyPage title="Returns" text={returnsPolicy || DEFAULT_RETURNS} />;
}
