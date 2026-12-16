# Coffee Dude

Mobile-first daily coffee ordering for Vercel. Next.js App Router and TypeScript handle the UI and API. Redis stores persistent data; each order is a separate Redis key so concurrent guests do not overwrite one shared order list.

## Local setup

1. Install Node.js 20 or newer and clone this repository.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in the values below.
4. Run `npm run dev` and open `http://localhost:3000`.

## Deploy to Vercel

1. Push the project to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. In the project Storage/Marketplace panel, add **Upstash Redis** and connect it to the project.
4. In **Settings → Environment Variables**, add `ADMIN_PASSWORD` and a long random `SESSION_SECRET`. Upstash normally supplies `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`; the app also accepts Vercel's `KV_REST_API_URL` and `KV_REST_API_TOKEN` names.
5. Deploy. Open `https://your-domain/admin`, sign in, then import `outputs/CoffeeDude-Menu/Coffee_Dude_Menu.xlsx` from Prices to load the menu transcribed from the supplied restaurant photos. Add the people list, start today's session and share its link.

## Environment variables

See `.env.example`. Never expose these values in client-side code. `SESSION_SECRET` must be a strong random value and must remain stable to keep existing admin cookies valid.

## Included flows

- Daily sessions reuse the same session for a date and keep a six-character share code.
- Guest orders are checked against current menu data on the server. Each order stores price snapshots.
- Admin pages poll the order data every five seconds while the page is visible.
- The Orders, Checklist and Bill views refresh from Redis. Delivery flags persist server-side.
- Admins can add a private Admin order with multiple food and drink items at custom quantities; it is excluded from the guest roster.
- Prices can be added, edited, marked unavailable, or imported from `.xlsx` with column mapping and a Replace or Update strategy.
- The Node.js Excel export includes an Orders sheet and an Item detail sheet. Locked sessions also enable high-resolution Drinks and Food PNG downloads and phone sharing.
- History opens past sessions with read-only order and delivery details. JSON backup and validated restore are in Settings.
- Settings includes working sample-data load and removal actions.

## Free-tier notes

Vercel Hobby functions are serverless and stateless. Redis is the source of truth; no local file storage or background process is used. Admin live updates use polling rather than WebSockets. Upstash and Vercel free-tier quotas and retention policies can change, so check their current dashboards before relying on a high-volume service.

## Data and security

Admin access uses an httpOnly, sameSite=lax cookie signed with `SESSION_SECRET`. Configure HTTPS in production so the cookie is secure. Wrong password and session-code attempts are rate-limited by client IP. Guests see active people's names and order-complete badges; order details are loaded only for the selected name. Since the guest flow uses a shared session code and has no individual identity check, share that link only with the intended group.
