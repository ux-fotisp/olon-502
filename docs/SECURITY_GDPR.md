# Security, Privacy & Operations (`ΩΛΟΝ 502`)

Covers EU GDPR / ePrivacy consent, external-media gating (Cloudflare Turnstile, SoundCloud), DAVE+R frontend resilience controls, response headers (shadow CSP), the threat-mitigation matrix, environment-variable scoping, secret rotation and the troubleshooting playbook. Server-side contact security (CSRF, rate limiting, mail transport) is specified in [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md); form setup in [CONTACT_FORM_SETUP.md](./CONTACT_FORM_SETUP.md).

---

## 1. EU GDPR & ePrivacy Cookie Consent

Implemented in `src/components/GdprCookieNotice.astro` and `src/lib/cookie-consent.ts`, mounted once in `BaseLayout.astro`.

### 1.1 First layer — discreet capsule (`#gdpr-cookie-bar`)
- Fixed, bottom-centered frosted capsule: `height: 38px` (`max-height: 40px`), `border-radius: 999px`, `blur(16px)` on `--frosted-card-*` tokens.
- **Viewport budget (≤ 5%):** measured at first visit on a clean profile, `441.05 × 37.99px` at `1440×900` (1.29%) and `329.38 × 37.99px` at `390×844` (3.80%). The CSS cap (`width: max-content; max-width: calc(100vw - 20px)`) bounds the worst case at ≈ 4.4–4.5%.
- **Equal prominence:** **Necessary** and **Accept** share the same size, border and typography (`28px` height); there is no pre-selected optional category.
- The bar only shows while no decision is stored; the `⚙` button opens the preferences dialog.

### 1.2 Second layer — preferences (`<dialog id="gdpr-preferences-dialog">`)
- *Strictly necessary* is locked on; *External Security & Media* is a single toggle with actions **Necessary only**, **Save selection**, **Accept all**.
- **Withdrawal (Art. 7(3)):** `SiteFooter.astro` exposes a `Cookie Settings` button (`[data-open-cookie-settings]`) on every page.

### 1.3 Consent record and storage inventory

| Key / cookie | Category | Purpose | Retention | Gate |
| :--- | :--- | :--- | :--- | :--- |
| `olon_cookie_consent` (`localStorage` + `SameSite=Lax` cookie) | Necessary | Stores `{ v: 1, mode, necessary: true, external, updatedAt }` | 180 days | Written on explicit choice |
| `__Host-olon_csrf` (`olon_csrf` on `localhost`) | Necessary | `HttpOnly; Secure; SameSite=Strict` signed CSRF token for the contact function (`Max-Age=3600`) | 1 hour / Session | Needed to submit the contact form |
| `olon-lang`, `cms502-theme` | Necessary (UI preference) | Locale and theme | Persistent (`localStorage`) | Local only |
| Cloudflare Turnstile (`challenges.cloudflare.com`) | External media/security | Anti-bot widget on contact form | Third party | Loaded only if `hasExternalConsent()` |
| SoundCloud player (`w.soundcloud.com`) | External media | Embedded audio in `/other-arts#music` | Third party | Iframe created only if `hasExternalConsent()` |
| 500px photography CDN/API (`*.500px.cloud`, `*.500px.org`, `api-neo.500px.com`) | External media | `@Sipno` photographs on `/other-arts`, `/other-arts/photography`, and `/other-arts/photography/[slug]` | Third party | Images & refresh loaded only if `hasExternalConsent()` (otherwise `plate-fallback.svg`) |

`saveCookieConsent()` dispatches `olon:consent-change`; consumers (contact form, `MusicEmbedStack`) react without a page reload. The site runs no advertising or analytics trackers.

### 1.4 Gated third-party content
- **Turnstile:** without consent the form shows an inline "Enable Turnstile" action plus the direct-correspondence fallback (`REF: CONSENT_NECESSARY_ONLY`).
- **SoundCloud:** `MusicEmbedStack.astro` ships only a facade (artist, collection, consent notice, enable button, link to SoundCloud). The static HTML contains no iframe. Enabling media (facade button or cookie dialog) creates the iframe in place; revoking consent and reloading restores the facade with zero SoundCloud requests (verified in browser).
- **500px:** `/other-arts#photography`, `/other-arts/photography`, and `/other-arts/photography/[slug]` ship `plate-fallback.svg` with `[data-500px-consent-bar]` and hold CDN URLs in `data-500px-src`; external loads and `/api/photos-500px` refresh execute only when `hasExternalConsent()` is `true`.
- **Legal pages & notices:** Bilingual `/privacy`, `/cookies`, and `/terms` pages (excluded from `/api/search-index.json` and sitemap) document `https://olon502.com`, zero web forms / zero form-PII collection, public direct email (`fotispastrakis@gmail.com`), Cloudflare `ASSETS`-only edge hosting, local preference storage (`olon_cookie_consent`, `olon-lang`, `cms502-theme`), optional consent-gated embeds (SoundCloud, 500px), and copyright/TDM opt-out terms. CSP enforces `form-action 'none'` with zero `challenges.cloudflare.com`.
- **4-Layer EU/Greek TDM Opt-Out Stack:** Expressly reserves rights under **EU DSM Directive 2019/790 Art. 4(3)**, **Greek Law 2121/1993 Art. 21B (added by Art. 9 Law 4996/2022)**, and **EU AI Act Art. 53(1)(c)** via: (1) `src/pages/robots.txt.ts` (`Disallow: /` for `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `meta-externalagent`; selective `Allow: /` for `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`; additive lowercase `Content-Usage: train-ai=n, search=y`), (2) `public/.well-known/tdmrep.json` (bare JSON array with strict integer `"tdm-reservation": 1`), (3) global `TDM-Reservation: 1` & `TDM-Policy: https://olon502.gr/terms` headers in `netlify.toml` (and `scripts/preview-dist.mjs`), and (4) `<meta name="tdm-reservation" content="1">` + `<meta name="tdm-policy">` in `BaseLayout.astro`.

---

## 2. DAVE+R Frontend Resilience Controls

Adapted from the DAVE+R framework (Define → Architect → Validate → Execute → Refine).

| Control | Gate ref. | Implementation |
| :--- | :--- | :--- |
| Adverse-action fallback | `C-C5`, `C-C7` | `ContactDispatchForm` / `NewsletterDispatchForm` show an opaque `REF:` code (`CONSENT_NECESSARY_ONLY`, `TURNSTILE_BLOCKED`, `TURNSTILE_FAILED`, `RATE_LIMITED`, `CSRF_SESSION`, `DELIVERY_FAILED`, `NETWORK_UNAVAILABLE`, `HTTP_<status>`) with a copy-message button and a prefilled `mailto:` so a blocked legitimate reader always has a route |
| Signal de-correlation | `C-C2` | Fresh `mountedTimestamp` on each navigation; a client dwell timer (≈ 3.05s) unlocks fast autofills instead of triggering the server's `< 3s` rejection |
| Upstream image fallback | `B-B3` | Photography pages deduplicate the `photos-500px` refresh and fall back to `public/media/photography/plate-fallback.svg` (no layout shift) |
| Shadow rollout of headers | `A-A3`, `A-A1` | `Content-Security-Policy-Report-Only` before any enforcing policy (section 3) |
| Narrative SVG accessibility | — | Double Diamond SVGs carry `<title>`, `<desc>` and `aria-labelledby` |

Turnstile also has a 6s watchdog: if the script is blocked or errors, the fallback appears with `REF: TURNSTILE_BLOCKED`.

---

## 3. Response Headers (`netlify.toml`, mirrored in `scripts/preview-dist.mjs`)

All routes: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`, and the report-only CSP:

```
default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com;
style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.500px.cloud https://*.500px.org https://500px.com;
font-src 'self' data:; connect-src 'self' https://challenges.cloudflare.com https://api-neo.500px.com;
media-src 'self' data: blob:; frame-src https://challenges.cloudflare.com https://w.soundcloud.com;
object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'
```

- `'unsafe-inline'` is required by Astro's inline hydration scripts (`'wasm-unsafe-eval'` was removed when Pagefind was retired).
- `/api/search-index.json` ships with `Cache-Control: public, max-age=0, must-revalidate` so browsers reuse fresh ETags across archive updates without serving stale entries.
- SoundCloud needs only `frame-src https://w.soundcloud.com`; the widget's own requests occur inside the iframe and are not governed by the parent policy. Browser verification showed zero parent-page reports.
- The policy stays in report-only mode until promotion is approved (roadmap).

---

## 4. Threat-Mitigation Matrix

| Risk | Mitigation | Where |
| :--- | :--- | :--- |
| Public traffic against PHP/MySQL | Public routes and `/_wp-media/*` are static on the CDN; readers never reach WordPress | `astro.config.mjs`, `src/lib/wp/media-mirror.ts` |
| Discovery of the WordPress origin | With `redirect_public_frontend` enabled, logged-out visits `302` to the site; `/wp-admin` and `/graphql` stay reachable | `wordpress/themes/cms-502-headless/index.php` |
| Comment spam, XML-RPC brute force | Comments/pingbacks disabled; `xmlrpc.php` returns `403`; version headers stripped | `class-studio-ux.php` |
| Draft-preview timing attacks / credential leakage | `cms502DraftPreview(id, token)` validated with `hash_equals()`; no WP passwords on Netlify | `class-graphql-api.php`, `src/pages/preview.astro` |
| CDN caching of drafts | `/preview` sends `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow` | `src/pages/preview.astro` |
| Indexing of deploy previews | `robots.txt` emits `Disallow: /` for non-production `CONTEXT` | `src/pages/robots.txt.ts` |
| Unsanitized admin meta | Nonces + capability checks + sanitizers on every meta box | `class-content-meta.php`, `class-jamstack-sync.php` |
| Form spam | Contact: CSRF + Turnstile + honeypot + dwell + rate limit; newsletter: Netlify honeypot (`bot-field`) | `netlify/functions/contact.mts`, `public/__forms.html` |
| Cross-origin GraphQL access | Scoped CORS (`Vary: Origin`; untrusted origins get no ACAO) | `class-jamstack-sync.php` |
| Secrets in the client bundle | Only `PUBLIC_*` variables reach the client; QA audit scans `dist/_astro` for secrets | `scripts`, QA suite |

---

## 5. Environment Variables & Secret Scoping

House rules: never put secrets in `netlify.toml` (it is committed and does not reach functions at runtime); never prefix secrets with `PUBLIC_`; keep `.env` and `wordpress/.env` gitignored.

| Variable | Plane | Secret | Purpose |
| :--- | :--- | :--- | :--- |
| `WP_GRAPHQL_URL` | Build + Functions | No | WordPress `/graphql` URL; unset falls back to Seed Studio |
| `CMS_502_PREVIEW_SECRET` | Functions + WordPress | **Yes** | Token for `/preview`; scope to Builds + Functions |
| `GITHUB_DISPATCH_URL` | WordPress option | No | GitHub `repository_dispatch` endpoint; only GitHub API or local verifier URLs are accepted |
| `PUBLIC_SITE_URL`, `WP_FORCE_SEED` | Build / dev | No | Canonical origin fallback; force local seed content |
| `CSRF_SECRET`, `TURNSTILE_SECRET_KEY`, `MAIL_API_KEY`, `MAIL_PROVIDER`, `MAIL_SENDER_EMAIL`, `CONTACT_RECIPIENT_EMAIL`, `ALLOWED_ORIGIN`, `PUBLIC_TURNSTILE_SITE_KEY` | Functions / Build | See [CONTACT_FORM_SETUP.md](./CONTACT_FORM_SETUP.md) | Contact delivery and anti-bot configuration |

---

## 6. Standard Operating Procedures

- **Pre-release gate:** `node ./scripts/verify-contact-security.mjs`, `npm run test:wlon`, `npm run test:search`, `npm run test:triage`, then `npm run verify` (build → Netlify pre-flight → 31-route smoke test), `npm run verify:seo`, and the QA audit (see [QA_TESTING.md](./QA_TESTING.md)).
- **Rotate `CMS_502_PREVIEW_SECRET`:** generate a 32+ character token → update it in WordPress (Settings → Jamstack 502) → update it in Netlify environment variables → redeploy.
- **Packaging, backup and restore of the WordPress bundle:** see [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md).

## 7. Troubleshooting Playbook

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| Site builds with sample posts | `WP_GRAPHQL_URL` unset or unreachable from the build container | Expose WordPress over public HTTPS and set the variable, then redeploy |
| WordPress Preview returns `401`/`403` | Secret mismatch | Copy the token from Settings → Jamstack 502 into `CMS_502_PREVIEW_SECRET` |
| Publishing does not start a deploy | Missing/invalid build hook | Create a hook in Netlify and paste it into Settings → Jamstack 502; test with **⚡ Publish to Netlify** |
| Netlify Forms entries missing | Form detection not enabled before deploy | Netlify UI → Forms → Enable form detection, then redeploy so `dist/__forms.html` is parsed |
| Contact email never arrives | `MAIL_API_KEY`/sender unset, or FormSubmit not yet activated | See [CONTACT_FORM_SETUP.md](./CONTACT_FORM_SETUP.md) |
| Search misses a custom entry | Entry is omitted from `buildUnifiedSearchCatalog()` in `src/data/catalog.ts` | Add it there and rebuild `/api/search-index.json` |
| SoundCloud/Turnstile never loads | External media not consented | Footer → Cookie Settings → enable *External Security & Media* |
