# Backend, Serverless Functions & Data Architecture (`ΩΛΟΝ 502`)

This document details the serverless backend, security controls, third-party data integrations, headless WordPress bridge, and Netlify deployment runtime for **ΩΛΟΝ 502**.

---

## 1. Runtime & Serverless Topology

The site deploys to **Netlify** as a hybrid static + serverless application (`@astrojs/netlify`):
- **Static Edge CDN (`dist/`):** Serves all `89` pre-rendered HTML pages, CSS/JS bundles, WOFF2 fonts, SVG assets, `/api/search-index.json`, and Pagefind WASM indexes at zero compute cost.
- **Netlify Functions (`netlify/functions/`):**
  1. `GET /.netlify/functions/csrf` (`netlify/functions/csrf.mts`) — Issues signed double-submit CSRF tokens (`resolveCsrfSecret` in `_shared/security.mts`).
  2. `POST /.netlify/functions/contact` (`netlify/functions/contact.mts`) — Hardened, rate-limited contact form delivery to `fotispastrakis@gmail.com` via `_shared/mail.mts`.
  3. `POST /.netlify/functions/submission-created` (`netlify/functions/submission-created.mts`) — Event-triggered forwarder for Netlify Forms (`quiet-dispatch`, `olon-contact`) routing dispatches to `fotispastrakis@gmail.com`.
  4. `GET /.netlify/functions/photos-500px` (`netlify/functions/photos-500px.mts`) — Live zero-expiry proxy for `@Sipno` 500px photography metadata and signed CDN URLs.
- **Pre-Launch Hosting Decision:** See Section 7 of [PROJECT_ROADMAP.md](./PROJECT_ROADMAP.md) for the GitHub Pages vs. Netlify / Cloudflare Pages custom-domain comparison table.
- **Astro On-Demand SSR Function (`.netlify/v1/functions/ssr`):** Powers `/preview` for passwordless WordPress draft previews.

---

## 2. Hardened Contact Form Backend (`csrf.mts` & `contact.mts`)

Designed for zero-cost production operation on Netlify Free Tier with defense-in-depth security:

### 2.1 Security Control Pipeline
1. **Strict Origin & Transport Enforcement:**
   - `netlify.toml` enforces HTTPS, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict CSP/frame headers.
   - `POST /.netlify/functions/contact` accepts trusted production origins (`wlon.netlify.app`, `olon-502.netlify.app`, optional `ALLOWED_ORIGIN`), `netlify.app` deploy previews, or local preview origins in dev, and rejects untrusted origins with HTTP `403`.
2. **Stateless Signed Double-Submit CSRF (`csrf.mts` → `contact.mts`):**
   - `GET /.netlify/functions/csrf` generates a random nonce signed via `HMAC-SHA256` using `CSRF_SECRET` (or deterministic process runtime fallback via `resolveCsrfSecret` when unconfigured on Netlify, preventing live `500`s), sets an `HttpOnly; Secure; SameSite=Strict; Path=/` cookie (`olon_csrf`), and returns the token in JSON.
   - Frontend echoes the token in `X-CSRF-Token`. Server validates both HMAC signature and constant-time equality (`crypto.timingSafeEqual`) between cookie and header; mismatches return HTTP `403`.
3. **Human Verification & Bot Traps:**
   - **Cloudflare Turnstile:** Server verifies `cf-turnstile-response` against `https://challenges.cloudflare.com/turnstile/v0/siteverify` using `TURNSTILE_SECRET_KEY` before any email dispatch (`400 TURNSTILE_FAILED` on failure).
   - **Honeypot (`website_url`):** Non-empty submission is rejected (`400`).
   - **Minimum Dwell Time:** Submissions faster than `3000ms` from form render timestamp are rejected (`400`).
4. **Strict Validation & Injection Prevention:**
   - `zod` schema validates `name` (`2–100` chars), `email` (strict RFC email, max `254` chars), `subject` (allowlisted enum: `General` / `Exhibition` / `Licensing` / `Collaboration`), and `message` (`10–2500` chars).
   - Rejects/strips CRLF (`\r`, `\n`) on header-bound fields to prevent SMTP/header injection and HTML-escapes all user inputs prior to email construction.
   - Recipient address is server-locked via `CONTACT_RECIPIENT_EMAIL` (default `fotispastrakis@gmail.com`) and can never be overridden by client payloads.
5. **Sliding-Window Per-IP Rate Limiting:**
   - Enforces `max 3 requests / 15 minutes` and `10 requests / 24 hours` keyed by `x-nf-client-connection-ip`.
   - Persists counters via **Netlify Blobs** (or Upstash Redis if configured), with in-memory fallback in local test mode. Exceeding limits returns HTTP `429 Too Many Requests` with `Retry-After` header.
6. **Transactional & Relay Email Delivery (`netlify/functions/_shared/mail.mts`):**
   - Supports **Resend** (free tier: 3,000/month, auto-using `onboarding@resend.dev` when sender is unset or `.netlify.app`) and **Brevo** (free tier: 300/day, defaulting sender to `CONTACT_RECIPIENT_EMAIL`) when `MAIL_API_KEY` is configured.
   - When `MAIL_API_KEY` is absent in Netlify production, automatically falls back to the zero-API-key **FormSubmit** AJAX relay (`https://formsubmit.co/ajax/fotispastrakis@gmail.com`), surfacing a clear `202` prompt only for the one-time FormSubmit inbox activation confirmation. Full setup steps are documented in [CONTACT_FORM_SETUP.md](./CONTACT_FORM_SETUP.md).

---

## 3. 500px Photography Integration (`src/lib/fivehundredpx.ts` & `photos-500px.mts`)

- **Upstream Source:** Official public GraphQL endpoint `https://api-neo.500px.com/graphql` queried for `getUser(username: "sipno")` with paginated `pageResources` (`55` photos + EXIF metadata: camera, lens, focal length, aperture, ISO, shutter speed, category, capture date, location, description, dimensions, and multi-size CDN URLs).
- **Resilient 3-Layer Fallback:**
  1. **Build-Time Fetch + Offline Snapshot:** `scripts/sync-500px-sipno.mjs` snapshots all `55` photos into `src/data/sipno-500px-snapshot.json` so builds never break if upstream rate-limits or goes offline.
  2. **Runtime Zero-Expiry Refresh (`/.netlify/functions/photos-500px`):** Because 500px image CDN URLs carry time-limited signatures, the photography pages can refresh fresh signed URLs on demand via `netlify/functions/photos-500px.mts` (also emulated locally in `scripts/preview-dist.mjs`).
  3. **Search Indexing:** All photography titles, descriptions, cameras, and locations are merged into `src/data/catalog.ts` and exposed in `/api/search-index.json`.

---

## 4. Headless WordPress Studio & Seed Fallback (`src/lib/wp/` & `wordpress/`)

- **Live Mode:** When `WP_GRAPHQL_ENDPOINT` is reachable, `src/lib/wp/client.ts` queries `WPGraphQL`, validates payloads with `zod`, and mirrors remote media assets locally into `public/_wp-media/` with SHA-256 content hashing.
- **Offline Seed Studio Mode:** When WordPress is offline, the client seamlessly falls back to the curated local dataset (`src/data/catalog.ts`, `src/data/poems.ts`, `src/data/about.ts`), ensuring deterministic builds and zero broken routes.
- **Draft Previews (`/preview`):** Verifies `CMS_502_PREVIEW_SECRET` using constant-time comparison before fetching unpublished WordPress revisions.
- **WordPress Bundle (`wordpress/`):** Includes `cms-502-core` plugin, `cms-502-headless` theme, Docker Compose stack, WP-CLI configuration scripts, and backup/restore tooling.

---

## 5. Environment Variables Reference

| Variable | Scope | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `CSRF_SECRET` | Server (Netlify) | Production | 32+ byte random secret for HMAC-SHA256 CSRF signing |
| `TURNSTILE_SECRET_KEY` | Server (Netlify) | Production | Cloudflare Turnstile server-side verification secret |
| `PUBLIC_TURNSTILE_SITE_KEY` | Client + Build | Production | Cloudflare Turnstile public site key rendered in contact form |
| `MAIL_PROVIDER` | Server (Netlify) | Production | `brevo` or `resend` |
| `MAIL_API_KEY` | Server (Netlify) | Production | API key for transactional email delivery |
| `MAIL_FROM_EMAIL` | Server (Netlify) | Production | Verified sender email address |
| `CONTACT_RECIPIENT_EMAIL` | Server (Netlify) | Production | Locked destination inbox (`fotispastrakis@gmail.com`) |
| `WP_GRAPHQL_ENDPOINT` | Build / SSR | Optional | Live headless WordPress GraphQL endpoint (falls back to Seed Studio if unset) |
| `CMS_502_PREVIEW_SECRET` | SSR (`/preview`) | Optional | Shared secret for passwordless WordPress draft previews |
