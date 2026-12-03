# Changelog — ontimegym

## 2026-12-03 — member accounts
- D1 schema for `users`, `sessions` and `auth_events` (`migrations/0001_users.sql`); passwords stored as PBKDF2-SHA256 hashes with a per-user salt.
- Pages Functions `functions/api/auth/{signup,login,logout,me}.js` with shared helpers in `functions/_lib/auth.js`; JWT session cookies signed with `jose` (MIT), plus per-IP throttles on signup and login.
- `account.html` + `account.js`: tabbed sign-in/create-account card, member panel with tier badge, free-week countdown, profile edit and sign out. Linked from the nav and footer.
- Credit: session tokens handled by [jose](https://github.com/panva/jose) (MIT License).

## 2026-10-28 — go live
- Added the `ontimegym` site to Cloudflare Pages and created the zone; Google Trust Services issued the TLS certificate at 14:44 UTC.
- Completed registration through Cloudflare Registrar (RDAP: 2026-10-28T15:00:05Z) and bound the custom domain to the Pages project.
- Created D1 `ontimegym-leads` (leads table) and shipped the first production deploy with live `/api/subscribe` capture.
- Deploy artifacts (`build/`) committed as produced for the Pages deploy.
- Note: Wayback captures from 2024 belong to a previous owner of the (since-dropped and re-registered) domain.

## 2026-10-14 — SEO
- schema.org HealthClub JSON-LD (24/7 opening hours) + meta polish.

## 2026-10-03 — lead capture
- Pages Function `functions/api/subscribe.js` backed by D1 (rate-limited); wrangler Pages config and build output dir.

## 2026-09-25 — tiers and join
- Membership tiers and final CTA with a first-name/email subscribe form (honeypot field ready for the spam guard).

## 2026-09-19 — programs
- "Pick your fight" program cards: coached classes, personal training.

## 2026-09-14 — community
- Community section with animated stat counters; scroll-reveal pass.

## 2026-09-08 — offer band
- Free-week offer band with trial sign-up CTA.

## 2026-09-02 — benefits
- Benefits grid section and shared section styling.

## 2026-08-26 — hero
- three.js barbell hero: bloom pass, pointer parallax, nav blur on scroll.

## 2026-08-17 — skeleton
- First static skeleton: fixed nav, hero copy, dark navy palette.
- Cloudflare Pages project scaffold (.gitignore, wrangler devDependency).
