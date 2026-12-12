# Egoist · Protect the Ego

The Egoist Drop 01 store. Next.js (App Router, TypeScript) on Vercel.

## What's where

| Path | What it is |
| --- | --- |
| `/` (`app/route.ts`) | The storefront. Served as one hand-built HTML page (the same page as the original prototype: hold-to-protect intro, 3D crest, front/back flip, zoom, bag, add-to-bag animation, hidden giveaway). Sizes, stock, size guide and footer links are filled in from the owner settings. Cached; rebuilt every 5 minutes or straight away when settings are saved. |
| `public/egoist.js` | All storefront interaction. Returning visitors skip the intro (add `?intro` to the address to see it again). |
| `public/store-extras.js` | The waitlist sign-up and the "Your order" link back to a buyer's order page. |
| `lib/markup.ts`, `lib/store-css.ts` | Storefront markup and styles. |
| `https://protecttheego.vercel.app` | The live store (`egoist-beta.vercel.app` forwards to it; `egoist.vercel.app` belongs to another Vercel account). `SITE_URL` in Vercel sets the address used in share previews. |
| `/admin` | Owner page (password: `ADMIN_PASSWORD`). Orders, waitlist, phone alerts, delivery setup, stock per size, size guide, contact links, policies, giveaway codes. |
| `/order/<id>?k=<key>` | The buyer's own order page: paid → courier booked → on the way → delivered, with the courier's tracking. Opens only with the private key in the link (from the confirmation page, the emails, or the owner's WhatsApp message). |
| `/api/waitlist` | Waitlist sign-up (WhatsApp number or email). Shows in the bag before checkout opens, and on the tee once every size is sold out. Max 5 sign-ups per connection per day; stored in `waitlist.json`. |
| `public/story.jpg` | The "Ego protected." Instagram story picture offered after buying. Made from `scripts/story/story.html` (render it at 1080×1920 to change it). |
| `/returns` | Returns policy (only exists once a policy is saved). |
| `/api/admin/alerts`, `public/sw.js`, `public/admin.webmanifest` | Phone alerts. Save `/admin` to the home screen, tap **Turn on order alerts**, and the phone pings for every new order and every giveaway find. Standard web push: no extra app, no cost. On iPhone this needs iOS 16.4+ and the page added to the home screen first. |
| `/api/giveaway/claim` | Issues giveaway codes: at most `GIVEAWAY_LIMIT` ever, one per connection, each usable once. |
| `/api/orders` | Places an order. **Off** until `ORDERS_OPEN=true`. Checks prices and stock on the server and redeems a giveaway code (one tee free, delivery still paid). |
| `/checkout`, `/checkout/complete` | Checkout: bag, contact, delivery address, live courier prices from Shipbubble, free-tee code, payment on Flutterwave's page. The payment is confirmed with Flutterwave directly (on return and by webhook, whichever comes first) before the order counts as paid. |
| `/api/checkout/rates`, `/api/orders` | Checkout steps 1 (address check + courier prices) and 2 (order + payment link). Prices and delivery fees only ever come from the server. |
| `/api/webhooks/flutterwave`, `/api/webhooks/shipbubble` | Payment confirmations and delivery updates. Both check the sender's signature. |
| `/delivery`, `/privacy`, `/returns` | Policy pages. Drafts in `lib/policies.ts` until the owner edits them on `/admin`. |
| `lib/orders.ts` | Order lifecycle: pending payment → paid (stock down, code used up, phone alert, receipt) → booked (owner taps "Book delivery") → delivered (Shipbubble webhook). |
| `lib/storage.ts` | JSON storage: private Vercel Blob store on Vercel, `./.data` files locally. |

## Environment variables

| Name | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Owner page password, 8+ characters. **Set this yourself** in the Vercel project. |
| `GIVEAWAY_LIMIT` | Most free tees the giveaway can give out (set to 2). |
| `ORDERS_OPEN` | `false` until checkout is built. |
| `GIVEAWAY_SALT` | Private salt for hashing connections (already set on Vercel). |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Keys for phone alerts (already set on Vercel). Generate new ones with `npx web-push generate-vapid-keys`. |
| `ORDER_WEBHOOK_URL` | Optional. Gets a JSON POST for every new order. |
| `BLOB_READ_WRITE_TOKEN` | Set automatically by the connected Blob store `egoist-data`. |

## Run locally

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD
npm run build && npm start   # or: npm run dev
```

Without `BLOB_READ_WRITE_TOKEN`, data is written to `./.data`.

## Deploy

The Vercel project `egoist` (team ARCHIVE) already exists, with its Blob store and variables. Push this repo to GitHub, then connect the repo to the project in Vercel. Every push to `main` deploys.

## Changing the storefront

`scripts/split-live.py` produces `lib/markup.ts`, `lib/store-css.ts` and `public/egoist.js` from the original single-file site, adding the store's changes and `scripts/store-additions.css`. If you don't have that original file, edit the three files directly instead (and stop using the script, or it will undo your edits).

## Going live with checkout

1. **Flutterwave**: finish business verification. Add `FLW_SECRET_KEY` (test key first) and `FLW_SECRET_HASH` on Vercel; in Flutterwave set the webhook URL `https://<site>/api/webhooks/flutterwave` with the same secret hash.
2. **Shipbubble**: create an account, add `SHIPBUBBLE_API_KEY` (sandbox first) on Vercel, set the webhook URL `https://<site>/api/webhooks/shipbubble`, and top up the wallet before real deliveries.
3. **Email (optional but recommended)**: Resend account + a verified domain, then `RESEND_API_KEY` and `EMAIL_FROM`.
4. **On `/admin`**: save the pickup address (Delivery setup), check the parcel size, read and adjust the three policies.
5. Set `ORDERS_OPEN=true` for **Preview** only, place test orders with test keys, then switch to live keys and turn it on for Production. Upgrade Vercel to Pro before taking real orders (the free plan is for non-commercial use).

Local testing without accounts: `MOCK_SERVICES=true` and `ORDERS_OPEN=true` in `.env.local` give a fake payment page and fake couriers.

## Not built yet

- Stock isn't reserved while someone is paying: if two people pay for the last unit at the same moment, the order is flagged "Oversold" on `/admin` and your phone is alerted.
- Order emails need a domain of your own (Resend won't send to customers from a vercel.app address).
