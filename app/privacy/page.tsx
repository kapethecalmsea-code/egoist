import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { DEFAULT_PRIVACY } from '@/lib/policies';
import PolicyPage from '../PolicyPage';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Privacy · Egoist' };

export default async function Privacy() {
  const { policies } = await getSettings();
  return <PolicyPage title="Privacy" text={policies.privacy || DEFAULT_PRIVACY} />;
}
