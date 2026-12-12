// The storefront. It is served as one hand-built HTML page (no React on this route), the same page as the
// original site, so phones download it once and nothing is sent twice. Stock, size guide and contact links are
// filled in from the owner's settings. The page is cached and rebuilt every 5 minutes, or straight away when
// the owner saves on /admin.
import { MARKUP } from '@/lib/markup';
import { STORE_CSS } from '@/lib/store-css';
import { getSettings, guideFilled, whatsappLink, type Settings } from '@/lib/settings';
import { SIZES, PRODUCTS } from '@/lib/products';
import { DEFAULT_DELIVERY, DEFAULT_RETURNS } from '@/lib/policies';
import { ordersOpen } from '@/lib/orders';

export const revalidate = 300;

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const SITE = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
const TITLE = 'Egoist · Protect the Ego';
const DESC = 'Drop 01 from Lagos. One black tee, printed in yellow front and back.';

function sizes(s: Settings) {
  const radios = SIZES.map(z => {
    const id = `s-tee-${z.toLowerCase()}`, out = s.stock[z] === 0;
    return `<input type="radio" name="s-tee" id="${id}" value="${z}"${out ? ' disabled' : ''}><label for="${id}"${out ? ' title="Sold out"' : ''}>${z}${out ? '<span class="sr"> (sold out)</span>' : ''}</label>`;
  }).join('\n        ');
  let html = `<fieldset class="sizes"><legend>Size</legend>\n        ${radios}\n      </fieldset>`;

  const low = SIZES.filter(z => { const n = s.stock[z]; return n !== null && n > 0 && n <= 3; }).map(z => `${z}: ${s.stock[z]} left`);
  if (low.length) html += `\n      <p class="stock-note">${esc(low.join(' · '))}</p>`;

  return html;
}

// the measurements, in the Size guide row under Add to bag
function guide(s: Settings) {
  if (!guideFilled(s)) return '<p class="guide-soon">Measurements coming soon. Between sizes? Message us before you order.</p>';
  const unit = s.sizeGuide.unit === 'cm' ? 'centimetres' : 'inches';
  const rows = SIZES.map(z => { const r = s.sizeGuide.rows[z]; return `<tr><td>${z}</td><td>${esc(r.chest || '—')}</td><td>${esc(r.length || '—')}</td></tr>`; }).join('');
  return `<div class="guide"><table><thead><tr><th>Size</th><th>Chest</th><th>Length</th></tr></thead><tbody>${rows}</tbody></table><p>Measured flat, in ${unit}.</p></div>`;
}

// the rows under Add to bag: Description, Size guide, Delivery information, Return & exchange policy
function info(s: Settings) {
  const paras = (t: string) => t.split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
  const row = (title: string, body: string) => `<details><summary>${title}</summary><div class="info-body">${body}</div></details>`;
  return `<div class="info">
        ${row('Description', `<ul>${(PRODUCTS.tee.details ?? []).map(d => `<li>${esc(d)}</li>`).join('')}</ul>`)}
        ${row('Size guide', guide(s))}
        ${row('Delivery information', paras(s.policies.delivery || DEFAULT_DELIVERY))}
        ${row('Return &amp; exchange policy', paras(s.returnsPolicy || DEFAULT_RETURNS))}
      </div>`;
}

function footer(s: Settings) {
  const { instagram, whatsapp, email } = s.contact;
  const links = [
    instagram && `<a href="https://instagram.com/${esc(instagram)}" rel="noopener" target="_blank">Instagram</a>`,
    whatsapp && `<a href="${esc(whatsappLink(whatsapp))}" rel="noopener" target="_blank">WhatsApp</a>`,
    email && `<a href="mailto:${esc(email)}">${esc(email)}</a>`,
    `<a href="/delivery">Delivery</a>`,
    `<a href="/returns">Returns</a>`,
    `<a href="/privacy">Privacy</a>`,
  ].filter(Boolean);
  return `<footer class="wrap">
    <span>Egoist © ${new Date().getFullYear()} · Lagos</span>
    ${links.length ? `<nav class="links" aria-label="Contact">${links.join('')}</nav>` : ''}
    <button type="button" id="replay">Replay intro</button>
  </footer>`;
}

function waitlist(reason: 'soldout' | 'launch') {
  const [title, sub] = reason === 'soldout'
    ? ['Sold out.', 'Drop 02 is coming. Leave your WhatsApp number or email and you\u2019ll hear first.']
    : ['Checkout opens soon.', 'Leave your WhatsApp number or email and we\u2019ll message you the moment it opens.'];
  return `<form class="waitlist" data-reason="${reason}" novalidate>
        <p class="wl-title">${title}</p>
        <p class="wl-sub">${sub}</p>
        <div class="wl-row"><input name="contact" type="text" inputmode="email" autocomplete="email" maxlength="120" placeholder="080… or you@email.com" aria-label="WhatsApp number or email"><button class="btn" type="submit">Notify me</button></div>
        <input class="wl-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="wl-msg" role="status" aria-live="polite"></p>
        <p class="wl-fine">Only for Egoist drops. Ask us any time to take you off. <a href="/privacy">Privacy</a></p>
      </form>`;
}

function head() {
  const img = SITE ? `${SITE}/opengraph-image.png` : '/opengraph-image.png';
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${TITLE}</title>
<meta name="description" content="${esc(DESC)}">
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="dark">
${SITE ? `<link rel="canonical" href="${SITE}/">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Egoist">
<meta property="og:locale" content="en_NG">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${esc(DESC)}">
${SITE ? `<meta property="og:url" content="${SITE}/">` : ''}
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="PROTECT THE EGO. Egoist Drop 01, Lagos: a black tee printed in yellow.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${TITLE}">
<meta name="twitter:description" content="${esc(DESC)}">
<meta name="twitter:image" content="${img}">
<link rel="icon" href="/icon.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,800;125,900&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="preload" href="/tee-text.webp" as="image">`;
}

export async function GET() {
  const settings = await getSettings();
  let body = MARKUP.replace('{{SIZES}}', sizes(settings)).replace('{{FOOTER}}', footer(settings)).replace('<!--INFO-->', info(settings));
  const soldOut = SIZES.every(z => settings.stock[z] === 0);
  if (soldOut) {
    body = body.replace('<button class="btn add" type="button">Add to bag</button>', `<button class="btn add" type="button" disabled>Sold out</button>\n      ${waitlist('soldout')}`);
  } else if (!ordersOpen()) {
    body = body.replace('<span class="note">Checkout opens soon.</span>', waitlist('launch'));
  }
  if (ordersOpen()) {
    body = body.replace('<button class="btn" type="button" disabled>Checkout</button>', '<a class="btn checkout" href="/checkout">Checkout</a>')
      .replace('<span class="note">Checkout opens soon.</span>', '<span class="note">Delivery options and payment on the next page.</span>');
  }
  const html = `<!DOCTYPE html>\n<html lang="en">\n<head>\n${head()}\n<style>\n${STORE_CSS}\n</style>\n</head>\n<body>\n${body}\n<script src="/egoist.js" defer></script>\n<script src="/store-extras.js" defer></script>\n</body>\n</html>\n`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
