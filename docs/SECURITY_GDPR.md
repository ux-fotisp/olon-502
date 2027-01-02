# Security, Privacy & Operations (`ΩΛΟΝ 502`)

## Temporal Status Board (Past / Present / Future)

> **Scope:** `Security, GDPR & TDM Compliance` | **Last Harmonized:** `2027-01-01` | **Master Board:** `docs/PROJECT_ROADMAP.md`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - Turnstile (`challenges.cloudflare.com`), CSRF cookies (`__Host-olon_csrf`), contact/newsletter form PII, and `test:triage` retired (PRs #9 & #11) | - Zero web forms / zero form PII; public direct `mailto:fotispastrakis@gmail.com`; `public/_headers` + `src/middleware.ts` (`form-action 'none'`); `workers_dev: false` | - Promote `Content-Security-Policy-Report-Only` to enforcing after live report review |
| - `olon502.gr` & `netlify.toml` headers replaced by `olon502.com` & `public/_headers` | - 4-layer EU/Greek TDM opt-out stack + consent-gated SoundCloud, 500px & `GTM-KTVTPZV6` analytics (Consent Mode v2) | - Optional Cloudflare Free WAF rule on `/api/*` and `/preview` |

Covers EU GDPR / ePrivacy consent, external-media gating (SoundCloud, 500px), consent-gated Google Tag Manager (`GTM-KTVTPZV6`) with Google Consent Mode v2, response headers (shadow CSP), the 4-layer EU/Greek TDM opt-out stack, threat mitigations, environment-variable scoping, and operations.

---

## 1. EU GDPR & ePrivacy Cookie Consent

Implemented in `src/components/GdprCookieNotice.astro` and `src/lib/cookie-consent.ts`, mounted once in `BaseLayout.astro`.

### 1.1 First layer — discreet capsule (`#gdpr-cookie-bar`)
- Fixed, bottom-centered frosted capsule: `height: 38px` (`max-height: 40px`), `border-radius: 999px`, `blur(16px)` on `--frosted-card-*` tokens.
- **Viewport budget (≤ 5%):** measured at `1.29%` (`1440×900`) and `3.80%` (`390×844`).
- **Equal prominence:** **Necessary** and **Accept** share identical size, border, and typography; no optional category is pre-selected.

### 1.2 Second layer — preferences (`<dialog id="gdpr-preferences-dialog">`)
- *Strictly necessary* is locked on; *External Media* (SoundCloud & 500px) and *Analytics & Measurement* (`GTM-KTVTPZV6`) are separate unchecked-by-default toggles with **Necessary only**, **Save selection**, and **Accept all**.
- **Withdrawal (Art. 7(3)):** `SiteFooter.astro` exposes `Cookie Settings` (`[data-open-cookie-settings]`) on every page. Disabling analytics resets Consent Mode v2 to `denied`, sets `window['ga-disable-GTM-KTVTPZV6'] = true`, and clears first-party `_ga*`, `_gid`, and `_gat*` cookies.

### 1.3 Storage inventory

| Key / provider | Category | Purpose | Retention | Gate |
| :--- | :--- | :--- | :--- | :--- |
| `olon_cookie_consent` (`localStorage` + `SameSite=Lax` cookie) | Necessary | Stores `{ v: 2, mode, necessary: true, external, analytics, updatedAt }` (legacy `v: 1` reads with `analytics: false`) | 180 days | Written on explicit choice |
| `olon-lang`, `cms502-theme` | Necessary (UI preference) | Locale and theme | Persistent (`localStorage`) | Local only |
| SoundCloud player (`w.soundcloud.com`) | External media | Embedded audio in `/other-arts#music` | Third party | Iframe created only if `hasExternalConsent()` |
| 500px photography CDN/API (`*.500px.cloud`, `*.500px.org`, `api-neo.500px.com`) | External media | `@Sipno` photographs on `/other-arts`, `/other-arts/photography`, and `/other-arts/photography/[slug]` | Third party | Images & `/api/photos-500px` refresh loaded only if `hasExternalConsent()` (otherwise `plate-fallback.svg`) |
| Google Tag Manager (`GTM-KTVTPZV6`, `www.googletagmanager.com`) | Analytics & measurement | Optional audience measurement via Consent Mode v2 (`ad_storage`, `ad_user_data`, `ad_personalization` permanently `denied`) | Third party / optional `_ga*` | Script injected only if `hasAnalyticsConsent()`; cleared on withdrawal |

Zero advertising/retargeting trackers, zero web forms, and zero server-side form PII collection exist on the site. Optional analytics (`GTM-KTVTPZV6`) and external media stay blocked until explicit prior consent. Public correspondence occurs solely if a visitor emails `fotispastrakis@gmail.com` directly from their own mail client.

### 1.4 4-Layer EU/Greek TDM Opt-Out Stack
Expressly reserves rights under **EU DSM Directive 2019/790 Art. 4(3)**, **Greek Law 2121/1993 Art. 21B (added by Art. 9 Law 4996/2022)**, and **EU AI Act Art. 53(1)(c)**:
1. `src/pages/robots.txt.ts` (`Disallow: /` for `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `meta-externalagent`; selective `Allow: /` for `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`; lowercase `Content-Usage: train-ai=n, search=y`).
2. `public/.well-known/tdmrep.json` (bare JSON array with strict integer `"tdm-reservation": 1` and `"tdm-policy": "https://olon502.com/terms"`).
3. Global `TDM-Reservation: 1` & `TDM-Policy: https://olon502.com/terms` headers in `public/_headers` and `src/middleware.ts` (mirrored in `scripts/preview-dist.mjs`).
4. `<meta name="tdm-reservation" content="1">` + `<meta name="tdm-policy">` in `BaseLayout.astro`.

---

## 2. Response Headers (`public/_headers` & `src/middleware.ts`)

All routes emit `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`, `TDM-Reservation: 1`, `TDM-Policy: https://olon502.com/terms`, and report-only CSP:

```
default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com;
style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.500px.cloud https://*.500px.org https://500px.com https://www.googletagmanager.com https://*.google-analytics.com;
font-src 'self' data:; connect-src 'self' https://api-neo.500px.com https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com;
media-src 'self' data: blob:; frame-src https://w.soundcloud.com https://www.googletagmanager.com;
object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'self'
```

- `form-action 'none'` enforces the zero-form contract (verified 0 `<form>` tags across all 94 built HTML files).
- `challenges.cloudflare.com` (Turnstile) and `'wasm-unsafe-eval'` (Pagefind) are permanently removed.
- `/api/search-index.json` ships with `Cache-Control: public, max-age=0, must-revalidate`.
- `wrangler.jsonc` sets `"workers_dev": false` (prevents duplicate production indexing on `*.workers.dev`) and `"preview_urls": true` (immutable PR previews built with `CF_NON_PROD=true` so `/robots.txt` serves `Disallow: /`).

---

## 3. Threat-Mitigation Matrix

| Risk | Mitigation | Where |
| :--- | :--- | :--- |
| Form spam, CSRF, mail-relay abuse | Entire form & mail stack removed; direct `mailto:` only + `form-action 'none'` CSP | `DirectContactBlock.astro`, `public/_headers`, `src/middleware.ts` |
| Duplicate indexing on `*.workers.dev` | `"workers_dev": false`; PR previews built with `CF_NON_PROD=true` | `wrangler.jsonc`, `.github/workflows/cloudflare-deploy.yml`, `src/pages/robots.txt.ts` |
| Public traffic against PHP/MySQL | All public routes & `/_wp-media/*` served statically from Cloudflare edge | `astro.config.mjs`, `src/lib/wp/media-mirror.ts` |
| Discovery of WordPress origin | `redirect_public_frontend` `302`-redirects logged-out visits to `https://olon502.com` | `wordpress/themes/cms-502-headless/index.php` |
| Comment spam, XML-RPC brute force | Comments/pingbacks disabled; `xmlrpc.php` returns `403`; version headers stripped | `class-studio-ux.php` |
| Draft-preview timing attacks / caching | `cms502DraftPreview` uses `hash_equals()`; `/preview` sends `Cache-Control: private, no-store` & `X-Robots-Tag: noindex, nofollow` | `class-graphql-api.php`, `src/pages/preview.astro` |
| Secrets in client bundle / Git | Only `PUBLIC_*` vars reach client; `.env`, `.wrangler/`, `worker-configuration.d.ts` gitignored | `.gitignore`, `scripts/verify-cloudflare-ready.mjs` |

---

## 4. Environment Variables & Secret Scoping

House rules: never put secrets in `wrangler.jsonc` or `netlify.toml`; never prefix secrets with `PUBLIC_`; keep `.env` and `wordpress/.env` gitignored.

| Variable | Plane | Secret | Purpose |
| :--- | :--- | :--- | :--- |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | GitHub Actions | **Yes** | Deploy & PR preview upload (`wrangler`) |
| `WP_GRAPHQL_URL` | GitHub Var + Worker Var | No | Optional live WordPress `/graphql` URL (Seed Studio fallback when unset) |
| `CMS_502_PREVIEW_SECRET` | Worker Secret + WordPress | **Yes** | Optional token for `/preview` |
| `CMS_502_GITHUB_DISPATCH_TOKEN` | WordPress `wp-config.php` | **Yes** | Optional PAT for `repository_dispatch` (`wordpress-content-updated`) |
| `PUBLIC_SITE_URL`, `CF_NON_PROD`, `WP_FORCE_SEED` | Build / CI | No | Canonical origin (`https://olon502.com`), preview `robots.txt` toggle, force seed mode |

---

## 5. Standard Operating Procedures

- **Pre-release gate:** `npx astro check`, `npm run build`, `npm run verify:cloudflare`, `npm run test:contact`, `npm run test:wlon`, `npm run test:search`, `npm run verify:seo`, `node ./scripts/run-qa-audit.mjs` (see [QA_TESTING.md](./QA_TESTING.md)).
- **Rotate `CMS_502_PREVIEW_SECRET`:** generate a 32+ character token → update in WordPress (Settings → Jamstack 502) → update Cloudflare Worker secret → redeploy.
- **WordPress packaging/backup/restore:** see [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md).
