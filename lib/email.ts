import 'server-only';
import { naira } from './products';

// Order emails through Resend (resend.com). Needs RESEND_API_KEY and EMAIL_FROM (an address on a domain
// verified in Resend, e.g. "Egoist <orders@yourdomain.com>"). Without them, emails are skipped and logged.
export const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

async function send(to: string, subject: string, body: string) {
  if (!emailReady()) { console.info(`email skipped (not set up): ${subject} → ${to}`); return false; }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html: layout(subject, body) }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) console.error('email failed', r.status, await r.text().catch(() => ''));
    return r.ok;
  } catch (e) { console.error('email failed', e); return false; }
}

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#000;color:#efe9e1;font:14px/1.6 'IBM Plex Mono',Menlo,monospace">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
<p style="margin:0 0 24px;font:900 22px/1 'Arial Black',Arial,sans-serif;color:#fbce0e;letter-spacing:.02em">EGOIST</p>
<h1 style="margin:0 0 16px;font:800 18px/1.3 Arial,sans-serif;color:#efe9e1">${esc(title)}</h1>
${body}
<p style="margin:32px 0 0;color:#8d8580;font-size:12px">Protect the ego. · Lagos</p>
</div></body></html>`;
}

type Line = { name: string; size: string; price: number };
const rows = (lines: Line[]) => lines.map(l => `<tr><td style="padding:6px 0">${esc(l.name)} · ${esc(l.size)}</td><td style="padding:6px 0;text-align:right">${naira(l.price)}</td></tr>`).join('');

export function sendReceipt(o: { to: string; name: string; orderId: string; link: string; lines: Line[]; discount: number; delivery: number; courier: string; eta: string; total: number }) {
  const body = `<p>Hi ${esc(o.name.split(' ')[0] || o.name)}, we've got your payment. Order <b style="color:#fbce0e">${esc(o.orderId)}</b>.</p>
<table style="width:100%;border-collapse:collapse;margin:16px 0;border-top:1px solid #26241f;border-bottom:1px solid #26241f">${rows(o.lines)}
${o.discount ? `<tr><td style="padding:6px 0">Free-tee code</td><td style="padding:6px 0;text-align:right">−${naira(o.discount)}</td></tr>` : ''}
<tr><td style="padding:6px 0">Delivery · ${esc(o.courier)}</td><td style="padding:6px 0;text-align:right">${naira(o.delivery)}</td></tr>
<tr><td style="padding:8px 0;font-weight:bold">Total paid</td><td style="padding:8px 0;text-align:right;font-weight:bold;color:#fbce0e">${naira(o.total)}</td></tr></table>
<p>${o.eta ? `Courier estimate: ${esc(o.eta)}. ` : ''}We'll email you again as soon as the courier has your order.</p>
<p><a href="${esc(o.link)}" style="display:inline-block;padding:12px 18px;background:#fbce0e;color:#000;text-decoration:none;font-weight:bold">See your order</a></p>
<p style="color:#8d8580;font-size:12px">That link shows your order's progress. Keep it to yourself: it shows your delivery address.</p>`;
  return send(o.to, `Order ${o.orderId} confirmed`, body);
}

export function sendShipped(o: { to: string; name: string; orderId: string; link: string; courier: string; trackingUrl: string }) {
  const body = `<p>Hi ${esc(o.name.split(' ')[0] || o.name)}, your order <b style="color:#fbce0e">${esc(o.orderId)}</b> is booked with ${esc(o.courier || 'the courier')}.</p>
<p><a href="${esc(o.link)}" style="display:inline-block;padding:12px 18px;background:#fbce0e;color:#000;text-decoration:none;font-weight:bold">Track your order</a></p>
${o.trackingUrl ? `<p style="font-size:12px">Or go straight to <a href="${esc(o.trackingUrl)}" style="color:#fbce0e">the courier's tracking page</a>.</p>` : ''}`;
  return send(o.to, `Order ${o.orderId} is on its way`, body);
}
