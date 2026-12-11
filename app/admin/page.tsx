import type { Metadata } from 'next';
import { adminEnabled, isAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { overview } from '@/lib/giveaway';
import { listOrders, ordersOpen } from '@/lib/orders';
import { listWaitlist } from '@/lib/waitlist';
import { deviceCount, publicKey } from '@/lib/push';
import { paymentsMode } from '@/lib/flutterwave';
import { shippingMode } from '@/lib/shipbubble';
import { emailReady } from '@/lib/email';
import { DEFAULT_DELIVERY, DEFAULT_PRIVACY, DEFAULT_RETURNS } from '@/lib/policies';
import AdminPanel from './AdminPanel';
import Login from './Login';
import './admin.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Owner · Egoist',
  robots: { index: false, follow: false },
  manifest: '/admin.webmanifest',
  appleWebApp: { capable: true, title: 'Egoist', statusBarStyle: 'black' },
};

export default async function AdminPage() {
  if (!adminEnabled()) {
    return (
      <main className="admin narrow">
        <h1>Owner page</h1>
        <p className="muted">Set an <b>ADMIN_PASSWORD</b> (8 or more characters) in the Vercel project&apos;s environment variables, then redeploy.</p>
      </main>
    );
  }
  if (!(await isAdmin())) return <main className="admin narrow"><Login /></main>;

  const [settings, giveaway, orders, devices, waitlist] = await Promise.all([getSettings(), overview(), listOrders(), deviceCount(), listWaitlist()]);
  return <AdminPanel initial={settings} giveaway={giveaway} orders={orders} waitlist={waitlist} ordersOpen={ordersOpen()} alertKey={publicKey()} alertDevices={devices}
    modes={{ payments: paymentsMode(), shipping: shippingMode(), email: emailReady() }} defaults={{ returns: DEFAULT_RETURNS, delivery: DEFAULT_DELIVERY, privacy: DEFAULT_PRIVACY }} />;
}
