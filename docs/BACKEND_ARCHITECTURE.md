# Backend, Workers & Data Architecture (`ΩΛΟΝ 502` · `olon502.com`)

## Temporal Status Board (Past / Present / Future)

> **Scope:** `Backend, Workers & Edge Runtime` | **Last Harmonized:** `2027-01-01` | **Master Board:** `docs/PROJECT_ROADMAP.md`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - Netlify Functions (`csrf.mts`, `contact.mts`, `submission-created.mts`), Netlify Blobs, Netlify Forms (`/__forms.html`), Brevo/Resend/FormSubmit, and Cloudflare `send_email` retired (PRs #9–#10) | - **Cloudflare Workers + Static Assets** (`wrangler.jsonc`: `ASSETS`-only, `workers_dev: false`, `preview_urls: true`, `run_worker_first: false`, `nodejs_compat`, `session.driver: 'lru-cache'`) | - Optional hosted WordPress Admin (`WP_GRAPHQL_URL`, `CMS_502_PREVIEW_SECRET`, `CMS_502_GITHUB_DISPATCH_TOKEN`) |
| - `CMS_502_Netlify_Sync` renamed & fixed to `CMS_502_Jamstack_Sync` (PRs #10 & #12) | - On-demand routes: `/preview`, `/api/photos-500px`, `src/middleware.ts`; direct `mailto:` contact; GitHub `repository_dispatch` (`wordpress-content-updated`) | - Pre-launch CSP enforcement after live report review |
| - Non-document WP starter fixtures (`on-keeping-a-small-notebook`, `room-502-after-rain`) replaced with canonical WLON entries (`fota-kamera-pame`, `eterofotoi-ilioi`) & `o-syllogikos-mas-karkinos` promoted (PR #14) | - Canonical WLON catalog hydrated (`about`, `8` poems, `3` publications; `choris-titlo` kept `unpublished`) | - |

This document details the Cloudflare Workers edge runtime, third-party data integrations, and optional headless WordPress bridge for **ΩΛΟΝ 502**.

---

## 1. Runtime & Edge Topology

The production site deploys to **Cloudflare Workers + Static Assets** using strictly the **`ASSETS`** binding (`wrangler.jsonc`):
- **`workers_dev: false`** disables the public `*.workers.dev` production alias so static HTML cannot be indexed on a duplicate hostname.
- **`preview_urls: true`** preserves immutable per-PR preview URLs uploaded by `npx wrangler versions upload` on non-draft same-repo PRs.
- **Static assets (`dist/`):** Serve pre-rendered HTML (`96` pages), CSS/JS bundles, fonts, `33` `1200×630` OG PNGs, and `/api/search-index.json` directly from the edge (`run_worker_first: false`, `not_found_handling: "404-page"`). Static headers and `301` redirects live in `public/_headers` and `public/_redirects`; `public/.assetsignore` excludes `_worker.js`, `_routes.json`, `server`, and `*.map`.
- **On-demand Worker routes (`dist/_worker.js/index.js`):** `/preview` serves passwordless WordPress draft previews, and `/api/photos-500px` refreshes consent-gated 500px metadata/CDN URLs. `src/middleware.ts` applies security and TDM headers to dynamic responses and sets `X-Robots-Tag: noindex, nofollow` on non-production hosts.
- **Contact:** Public contact uses direct `mailto:fotispastrakis@gmail.com` (`DirectContactBlock.astro`). Zero form endpoints, zero email bindings, and zero KV, R2, D1, Queues, or Durable Objects are configured.
- **WordPress publishing:** `CMS_502_Jamstack_Sync` (`wordpress/plugins/cms-502-core/includes/class-jamstack-sync.php`) dispatches minimal secret-free GitHub `repository_dispatch` (`{"event_type":"wordpress-content-updated"}`) to `.github/workflows/cloudflare-deploy.yml`.
- **Legacy redirect:** `netlify.toml` remains strictly as a no-op `wlon.netlify.app` → `https://olon502.com/:splat` `301` redirect stub (`publish = "public"`). Do not delete until Netlify auto-publishing is confirmed paused.

---

## 2. 500px Photography Integration (`src/lib/fivehundredpx.ts` & `src/pages/api/photos-500px.ts`)

- **Upstream Source:** Official public GraphQL endpoint `https://api-neo.500px.com/graphql` queried for `getUser(username: "sipno")` with paginated `pageResources` (`55` photos + EXIF metadata: camera, lens, focal length, aperture, ISO, shutter speed, category, capture date, location, description, dimensions, and multi-size CDN URLs).
- **Resilient 3-Layer Fallback:**
  1. **Build-Time Fetch + Offline Snapshot:** `scripts/sync-500px-sipno.mjs` snapshots all `55` photos into `src/data/sipno-500px-snapshot.json` so builds never break if upstream rate-limits or goes offline.
  2. **Runtime Refresh (`/api/photos-500px`):** Because 500px image CDN URLs carry time-limited signatures, the photography pages refresh signed URLs on demand through the Astro Worker route (also emulated locally in `scripts/preview-dist.mjs`).
  3. **Search Indexing:** All photography titles, descriptions, cameras, and locations are merged into `src/data/catalog.ts` and exposed in `/api/search-index.json`.

---

## 3. Headless WordPress Studio & Seed Fallback (`src/lib/wp/` & `wordpress/`)

- **Live Mode:** When `WP_GRAPHQL_URL` is reachable, `src/lib/wp/client.ts` queries `WPGraphQL`, validates payloads with `zod`, and mirrors remote media assets locally into `public/_wp-media/` with SHA-256 content hashing (skipping disk writes on edge/serverless runtimes).
- **Offline Seed Studio & Google Drive MDX Pipeline:** When WordPress is unset or unreachable, the client falls back to the local dataset hydrated from `src/content/{about,poems,publications}/*.mdx` (`src/content.config.ts`, `src/data/catalog.ts`, `src/data/about-double-diamond.ts`). Google Drive remains the authoring source; exports are staged via `.agent/skills/wlon-p0-conflict-check/`, `wlon-p1-extract-audit/`, `wlon-p2-repair-translate/`, and `wlon-p3-review-commit/` (`scripts/wlon-phases.mjs`, `wlon-fetch.mjs`, `wlon-ingest.mjs`). Only `published` entries are emitted to repository MDX; drafts remain in Drive.
- **Draft Previews (`/preview`):** Reads `CMS_502_PREVIEW_SECRET` from `Astro.locals.runtime.env` (falling back to `process.env` / `import.meta.env`) and validates against WordPress `cms502DraftPreview(id, token)` (`hash_equals()`).
- **WordPress Bundle (`wordpress/`):** Includes `cms-502-core` plugin (`CMS_502_Jamstack_Sync` + `CMS_502_GraphQL_API`), `cms-502-headless` theme, Docker Compose stack, WP-CLI scripts, and backup/restore tooling. See `wordpress/README.md`.

---

## 4. Environment Variables Reference

| Variable / Secret | Scope | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `CLOUDFLARE_API_TOKEN` | GitHub Actions Secret | Production / PR Previews | Deploy & `wrangler versions upload` authentication |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub Actions Secret | Production / PR Previews | Target Cloudflare account |
| `WP_GRAPHQL_URL` | GitHub Variable + Worker Var | Optional | Live headless WordPress `/graphql` URL (defaults to Seed Studio fallback if unset) |
| `CMS_502_PREVIEW_SECRET` | Worker Secret + WordPress | Optional | Shared secret for passwordless `/preview` draft rendering |
| `CMS_502_GITHUB_DISPATCH_TOKEN` | WordPress `wp-config.php` | Optional | Fine-grained PAT sending `repository_dispatch` (`wordpress-content-updated`) |
| `PUBLIC_SITE_URL`, `CF_NON_PROD`, `WP_FORCE_SEED` | Build / CI | Optional | Canonical origin (`https://olon502.com`), preview `robots.txt` toggle, force seed mode |
| `WLON_GDOC_ID` | Local CLI (`wlon:fetch` / `wlon:ingest`) | Optional | Google Drive document ID for `"Wlon-Content — Ingestion-Ready"` |

*(Zero Email Service, Turnstile, CSRF, or KV credentials are required.)*

---

## 5. System Topology

```mermaid
flowchart LR
  subgraph WP["Optional authoring (headless WordPress)"]
    Admin["wp-admin writing studio"] --> GQL["WPGraphQL /graphql"]
    Plugin["cms-502-core (CMS_502_Jamstack_Sync)"] --> GQL
  end
  subgraph CI["GitHub Actions (cloudflare-deploy.yml @v7)"]
    Build["Astro 5 build + verify gates"]
  end
  subgraph Edge["Cloudflare Workers Free ($0, ASSETS-only)"]
    Assets["Static Assets (dist/, 94 HTML + 32 OG PNGs)"]
    Worker["Worker: /preview, /api/photos-500px, middleware.ts"]
  end
  Plugin -- "repository_dispatch (wordpress-content-updated)" --> Build
  GQL -. "optional build fetch" .-> Build
  Build --> Assets
  Build --> Worker
```
