# Egoist · Protect the Ego

The Egoist Drop 01 store. Next.js (App Router, TypeScript) on Vercel.

## What's where

| Path | What it is |
| --- | --- |
| `/` (`app/route.ts`) | The storefront. Served as one hand-built HTML page (the same page as the original prototype: hold-to-protect intro, 3D crest, front/back flip, zoom, bag, add-to-bag animation, hidden giveaway). Sizes, stock, size guide and footer links are filled in from the owner settings. Cached; rebuilt every 5 minutes or straight away when settings are saved. |
| `public/egoist.js` | All storefront interaction. |
| `lib/markup.ts`, `lib/store-css.ts` | Storefront markup and styles. |
| `/admin` | Owner page (password: `ADMIN_PASSWORD`). Stock per size, size guide, contact links, returns policy, giveaway codes, orders. |
| `/returns` | Returns policy (only exists once a policy is saved). |
| `/api/admin/alerts`, `public/sw.js`, `public/admin.webmanifest` | Phone alerts. Save `/admin` to the home screen, tap **Turn on order alerts**, and the phone pings for every new order and every giveaway find. Standard web push: no extra app, no cost. On iPhone this needs iOS 16.4+ and the page added to the home screen first. |
| `/api/giveaway/claim` | Issues giveaway codes: at most `GIVEAWAY_LIMIT` ever, one per connection, each usable once. |
| `/api/orders` | Places an order. **Off** until `ORDERS_OPEN=true`. Checks prices and stock on the server and redeems a giveaway code (one tee free, delivery still paid). |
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

`scripts/split-live.py` produced `lib/markup.ts`, `lib/store-css.ts` and `public/egoist.js` from the original single-file site, once. From now on, edit those three files directly.

## Not built yet

- Checkout: Flutterwave payment, delivery address form, delivery fee. The order API is ready for it.
- Stock is not reduced automatically. It should be reduced once payment is confirmed, as part of checkout.
