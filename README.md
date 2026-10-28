# ontimegym.com — OnTime Gym landing site

24/7 gym marketing site with lead capture.

- **Stack:** static landing page (three.js hero) + Cloudflare Pages Functions + D1 (`ontimegym_leads`)
- **Lead flow:** subscribe form -> `functions/api/subscribe.js` -> D1 `leads` table (rate-limited)
- **Deploy:** `wrangler pages deploy build --project-name ontimegym` (creds in `.cloudflare.env`, gitignored)
- **Domain:** ontimegym.com (Cloudflare proxy)

See `CHANGELOG.md` for the build history.
