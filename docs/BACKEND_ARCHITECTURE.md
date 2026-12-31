# Backend, Workers & Data Architecture (`ΩΛΟΝ 502` · `olon502.com`)

> **Cloudflare Workers Migration (`feat/cloudflare-olon502-migration`):** Production runtime moved from Netlify to **Cloudflare Workers + Static Assets** with a minimal **`ASSETS`-only** binding (`wrangler.jsonc`: `nodejs_compat`, `run_worker_first: false`, `not_found_handling: "404-page"`, `session.driver: 'lru-cache'` — zero `EMAIL` binding, zero `SESSION` KV, zero Images binding). All contact/newsletter forms, Turnstile, CSRF, and mail endpoints have been retired in favor of direct `mailto:fotispastrakis@gmail.com` (`DirectContactBlock.astro`). On-demand Worker routes are strictly `/preview` and `/api/photos-500px` plus `src/middleware.ts`. WordPress publishes trigger minimal GitHub `repository_dispatch` (`wordpress-content-updated`) → `.github/workflows/cloudflare-deploy.yml`. Legacy `netlify.toml` remains strictly as a one-time `wlon.netlify.app` → `https://olon502.com/:splat` `301` redirect stub.

This document details the serverless backend, security controls, third-party data integrations, headless WordPress bridge, and historical Netlify deployment notes for **ΩΛΟΝ 502**.

---

## 1. Runtime & Serverless Topology

The site deploys to **Netlify** as a hybrid static + serverless application (`@astrojs/netlify`):
- **Static Edge CDN (`dist/`):** Serves all `93` pre-rendered HTML pages, CSS/JS bundles, WOFF2 fonts, SVG assets, and the lazy-loaded unified `/api/search-index.json` index at zero compute cost (Pagefind retired).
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
- **Offline Seed Studio & Google Drive MDX Pipeline:** When WordPress is offline, the client seamlessly falls back to the local dataset hydrated from `src/content/{about,poems,publications}/*.mdx` (`src/content.config.ts`, `src/data/catalog.ts`, `src/data/about-double-diamond.ts`). Google Drive remains the source of truth for this collection; a human starts export and review through the modular 4-phase skills (`.agent/skills/wlon-p0-conflict-check/`, `wlon-p1-extract-audit/`, `wlon-p2-repair-translate/`, `wlon-p3-review-commit/`, orchestrated by `.agent/workflows/wlon-latest-entry.md` and `.agent/skills/wlon-latest-entry/`). The scripts `scripts/wlon-phases.mjs`, `scripts/wlon-fetch.mjs`, and `scripts/wlon-ingest.mjs` stage and validate the exported content. Only `published` entries are emitted to repository MDX; unpublished entries remain in Drive. Ingested public changes go through pull-request review before merge/deploy. The manifest tracks SHA-256 block hashes, immutable published slugs, and `301` slug redirects in `netlify.toml`. The already tracked `choris-titlo.mdx` is a legacy exception requiring a separate remediation decision.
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
| `WLON_GDOC_ID` | Local CLI (`wlon:fetch` / `wlon:ingest`) | Optional | Google Drive file ID for `"Wlon-Content — Ingestion-Ready"` (auto-resolved via `gdrive readonly search` when omitted) |


---

## 6. Netlify Forms & Dual Submission

Two native forms are registered for Netlify's deploy-time parser in `public/__forms.html` (required because the SSR adapter would otherwise intercept `POST /`): `quiet-dispatch` (honeypot `bot-field`) and `olon-contact` (honeypot `website_url`).

- **`olon-contact` (`ContactDispatchForm.astro`):** on submit the browser sends the URL-encoded payload to `POST /__forms.html` (so Netlify records the submission) **and** the JSON payload to `POST /.netlify/functions/contact` (CSRF, Turnstile, rate limit, direct mail). Security rejections from the function (`400`/`403`/`429`) are surfaced to the reader with the fallback panel; if Netlify Forms succeeded and the function returned something else (for example `202` activation pending, or no mail key), the reader sees a success message because the entry is stored in Netlify.
- **`quiet-dispatch` (`NewsletterDispatchForm.astro`):** posts to `/__forms.html`; a secondary function relay runs when the note has at least 10 characters.
- **`submission-created.mts`:** Netlify triggers this function for every native form entry and forwards it through `_shared/mail.mts` to the locked recipient.
- **Local preview:** `scripts/preview-dist.mjs` emulates both forms on `POST /__forms.html` (`olon-contact`: name ≥ 2, valid email, subject, message ≥ 10, empty `website_url`; `quiet-dispatch`: name ≥ 2, valid email, note ≥ 4, empty `bot-field`). `scripts/verify-netlify-ready.mjs` asserts that `dist/__forms.html` registers both forms.

Netlify Forms' free plan caps submissions per month; the function path (Resend/Brevo/FormSubmit) is the primary delivery mechanism.

---

## 7. System Topology & Architecture Decisions

```mermaid
flowchart LR
  subgraph WP["Private authoring (headless WordPress, optional)"]
    Admin["wp-admin writing studio"] --> GQL["WPGraphQL /graphql"]
    Plugin["cms-502-core plugin"] --> GQL
  end
  subgraph Build["Build (Astro 5)"]
    Client["Typed GraphQL client + Zod + Seed Studio"] --> SSG["Static HTML, RSS, sitemap, /api/search-index.json"]
    Mirror["SHA-256 media mirror (/_wp-media/)"] --> SSG
  end
  subgraph Edge["Delivery (Netlify free tier)"]
    CDN["Edge CDN"]
    Fn["Functions: csrf, contact, submission-created, photos-500px, SSR /preview"]
    Forms["Netlify Forms (/__forms.html)"]
  end
  GQL --> Client
  GQL --> Mirror
  Plugin -- "shutdown build hook" --> Build
  SSG --> CDN
```

**Publish lifecycle:** Publish in Gutenberg → plugin queues a non-blocking POST to the Netlify build hook on PHP `shutdown` (15s cooldown) → Netlify runs `npm run build` (GraphQL fetch, media mirroring to `public/_wp-media/<sha256>-<name>.<ext>`, static render, `/api/search-index.json`) → atomic deploy.
**Draft preview:** Preview in WordPress → `/preview?id=…&token=…` → SSR function queries `cms502DraftPreview(id, token)` (constant-time token check, autosave overlay) → private, `noindex` response.

| ADR | Decision | Rationale |
| :--- | :--- | :--- |
| 001 | Astro 5 static-first + WordPress as a private studio | Readers never touch PHP/MySQL; only `/preview` and the functions run on demand |
| 002 | Netlify Free over Vercel Hobby | Commercial use allowed, hard caps (no surprise bills), built-in forms |
| 003 | One external WP plugin (`WPGraphQL`) + in-repo `cms-502-core` / `cms-502-headless` | No paid plugins; schema reproducible from Git |
| 004 | PHP `shutdown` webhook instead of `WP-Cron` | Builds fire reliably even with zero traffic to WordPress |
| 005 | Build-time media mirroring | Independent of WordPress uptime; backend hostname never leaks |
| 006 | Token-based draft preview | No WordPress credentials stored in the frontend host |
| 007 | CSS custom properties over utility CSS | Tokens mirror Figma variables; fast builds (see [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)) |

**Cost:** Netlify free tier, static `/api/search-index.json` client search and in-repo WPGraphQL extensions are `$0`; WordPress hosting is `$0` locally or roughly `$2.50/month` on shared PHP. See the zero-cost roadmap in [PROJECT_ROADMAP.md](./PROJECT_ROADMAP.md).

---

## 8. WordPress Content Model

All backend code is in `wordpress/` (see also `wordpress/README.md`, the bundle quickstart, which is intentionally kept next to the code).

| Entity | Fields (GraphQL) | Notes |
| :--- | :--- | :--- |
| `post` | `readingTimeMins` (auto from word count), `isFeatured` | Prose via standard Gutenberg blocks |
| `poem` (CPT) | `epigraph`, `compositionNote`, `audioUrl` (`.mp3`/`.m4a`), `preserveWhitespace` (default `true`), `isFeatured` | Opens in a `core/verse` block; line breaks and indents preserved |
| `category` (shared) | `accentToken` (`neutral`/`terracotta`/`sage`/`slate`/`ink`), `totalEntriesCount` | Shared by posts and poems |
| Home (`cms502HomePage`) | hero headline/subheadline, `whatThisIs`, `howItStarted`, CTA label/path, `extraContent`, `curatedEntries` | Falls back to featured/recent entries |
| About (`cms502AboutPage`) | `title`, `leadStatement`, `content`, featured image, `colophonNote` | Page with slug `about` |

Studio hardening: comments, pingbacks and XML-RPC disabled; admin dashboard replaced with a writing-studio widget; internal Gutenberg permalinks are rewritten to relative routes during GraphQL queries while `/wp-content/uploads/...` URLs remain intact for mirroring. Ready-to-run queries: `wordpress/graphql-queries.graphql`.

---

## 9. Local Run & Netlify Transfer

| Mode | Command | Result |
| :--- | :--- | :--- |
| Smart launcher | `npm run local` | Provisions `.env` files, starts Docker WordPress if Docker is running (otherwise Seed Studio), launches Astro on `http://localhost:4321` |
| Frontend only | `npm run local:frontend` or `npm run dev` | Seed Studio or live WordPress if reachable |
| Production preview | `npm run build` then `npm run preview` (`node ./scripts/preview-dist.mjs --port <n>`) | Serves `dist/` with `/api/search-index.json`, headers, and local emulation of the CSRF, contact, 500px and Netlify Forms endpoints |
| Full gate | `npm run verify` | Build + Netlify pre-flight + 31-route smoke test |
| Netlify runtime | `npm run netlify:dev` | Functions and headers via Netlify CLI (`http://localhost:8888`) |

Draft previews can be inspected offline in dev at `/preview?demo=poem` and `/preview?demo=post`.

**Deploying to Netlify** (`netlify.toml` already sets `publish = "dist"`, `command = "npm run build"`, Node 22, esbuild bundler):
1. Import the GitHub repository (or use the Deploy button / `npm run netlify:transfer`).
2. Add environment variables (`WP_GRAPHQL_URL` optional on first deploy; `CMS_502_PREVIEW_SECRET`; contact variables per [CONTACT_FORM_SETUP.md](./CONTACT_FORM_SETUP.md)).
3. Enable **Forms → form detection** once, then redeploy.
4. For WordPress: set permalinks to *Post name*, activate `WPGraphQL`, upload the zips from `npm run wp:package`, create a Netlify build hook and paste it, with the frontend URL and the matching preview secret, in **Settings → Jamstack 502**; enable *Headless Public Redirect* once hosted publicly.

**WordPress operations:**

| Task | Command |
| :--- | :--- |
| Start local studio | `cd wordpress` then `docker compose up -d` (`http://localhost:8080/wp-admin`) |
| Package plugin/theme zips (POSIX-safe) | `npm run wp:package` |
| Configure Settings → Jamstack 502 | `npm run wp:configure` |
| GraphQL + preview smoke test | `npm run wp:verify` (and `npm run wp:verify:be03`) |
| Backup (SQL, WXR, uploads) | `npm run wp:backup` |
| Restore (optional domain rewrite) | `powershell -File ./wordpress/scripts/restore-content.ps1 -NewSiteUrl "<url>"` |

Use the packager rather than `Compress-Archive`: Windows zips can contain backslash entries that Linux PHP hosts fail to unpack.

---

## 10. WordPress Backend QA Record (2026-12-08)

The headless backend passed its local audit after five defects were fixed: stale preview secret and Docker stderr handling in `verify-graphql.ps1`; secret sync in `bootstrap-wp.sh`; UTF-16 output and container targeting in the backup/restore scripts; `xmlrpc.php` returning `200` (now `403`); permissive GraphQL CORS (now scoped with `Vary: Origin`).

Verified: PHP 8.3 lint on all plugin/theme files, PowerShell AST checks on all scripts, valid `theme.json` and Compose config, `ABSPATH` guards, nonces and capability checks, `hash_equals()` on preview, POSIX-clean zips, idempotent bootstrap, all GraphQL schema checks, XML-RPC `403`, CORS scoping, permalink normalization, a live WordPress → Astro build with zero Seed fallback, and a backup/restore round trip. Not tested locally: a live Netlify build-hook delivery and the public redirect (static review only); these belong to cloud cutover.

Remaining backend work (cloud host provisioning, production settings and secrets, launch content, scheduled off-site backups) is tracked in [PROJECT_ROADMAP.md](./PROJECT_ROADMAP.md).
