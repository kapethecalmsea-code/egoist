import { mockMode } from '@/lib/mock';

export const dynamic = 'force-dynamic';

// Stand-in for Flutterwave's payment page in mock mode only (local testing). Never available in production.
export async function GET(req: Request) {
  if (!mockMode()) return new Response('Not found', { status: 404 });
  const u = new URL(req.url);
  const tx = (u.searchParams.get('tx_ref') || '').replace(/[^A-Z0-9-]/gi, '');
  const amount = (u.searchParams.get('amount') || '0').replace(/\D/g, '');
  const back = new URL(u.searchParams.get('redirect') || '/', u.origin);
  if (back.origin !== u.origin) return new Response('Bad redirect', { status: 400 });
  const ok = new URL(back); ok.search = new URLSearchParams({ status: 'successful', tx_ref: tx, transaction_id: `mock-${tx}-${amount}` }).toString();
  const no = new URL(back); no.search = new URLSearchParams({ status: 'cancelled', tx_ref: tx }).toString();
  return new Response(`<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>Test payment</title>
<body style="margin:0;font:16px/1.5 system-ui;background:#f4f4f4;display:grid;place-items:center;min-height:100vh">
<div style="background:#fff;padding:28px;max-width:340px;border-radius:8px;box-shadow:0 2px 12px #0002">
<p style="margin:0 0 4px;color:#f5a623;font-weight:700">TEST PAYMENT PAGE</p>
<p style="margin:0 0 18px;color:#555">Stands in for Flutterwave while testing. No money moves.</p>
<p style="margin:0 0 18px">Order <b>${tx}</b><br>Amount <b>₦${Number(amount).toLocaleString('en-NG')}</b></p>
<a id="pay" href="${ok}" style="display:block;text-align:center;padding:14px;background:#f5a623;color:#000;text-decoration:none;font-weight:700;border-radius:6px">Pay ₦${Number(amount).toLocaleString('en-NG')}</a>
<a id="cancel" href="${no}" style="display:block;text-align:center;padding:12px;color:#555">Cancel</a></div></body>`, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
