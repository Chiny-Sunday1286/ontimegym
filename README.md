# ontimegym.com — OnTime Gym landing site

24/7 gym marketing site with lead capture and member accounts.

- **Stack:** static landing page (three.js hero) + Cloudflare Pages Functions + D1 (`ontimegym-leads`)
- **Lead flow:** subscribe form -> `functions/api/subscribe.js` -> D1 `leads` table (rate-limited)
- **Members:** `account.html` -> `/api/auth/*` -> D1 `users` / `sessions` / `auth_events`
- **Deploy:** `wrangler pages deploy` (creds in `.cloudflare.env`, gitignored)
- **Domain:** ontimegym.com (Cloudflare proxy)

## Member accounts

| Endpoint | Method | Body | Notes |
| --- | --- | --- | --- |
| `/api/auth/signup` | POST | `{ email, password, display_name? }` | 8+ char password, 5 sign-ups/hour/IP |
| `/api/auth/login` | POST | `{ email, password }` | 20 attempts/10 min/IP |
| `/api/auth/logout` | POST | — | deletes the session row |
| `/api/auth/me` | GET / PATCH | `{ display_name }` | session required |

- Passwords: **PBKDF2-SHA256**, 100k iterations, per-user 16-byte salt. The iteration count lives inside the stored hash (`pbkdf2$sha256$<iters>$<salt>$<hash>`) so it can be raised without breaking existing accounts.
- Sessions: opaque `sid` in D1 + signed **JWT** cookie (`HttpOnly; Secure; SameSite=Lax`, 7 days). Logout revokes server-side, so a stolen cookie dies with the session.
- Schema: `migrations/0001_users.sql`. Apply with
  `wrangler d1 execute ontimegym-leads --remote --file=migrations/0001_users.sql`.
- Secrets: `AUTH_SECRET` (32+ chars) — `wrangler pages secret put AUTH_SECRET --project-name ontimegym`; locally in `.dev.vars` (gitignored).
- Local: `wrangler pages dev` + `wrangler d1 execute ontimegym-leads --local --file=migrations/0001_users.sql`.

## Credits

- **[jose](https://github.com/panva/jose)** (MIT) — JWT signing/verification for session cookies. Panva's implementation is the reason this uses a standard, auditable token format instead of hand-rolled HMAC.
- Palette and section schema follow the same public references noted in the CHANGELOG.

See `CHANGELOG.md` for the build history.
