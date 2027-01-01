# QA & Verification Handbook (`ΩΛΟΝ 502`)

## Temporal Status Board (Past / Present / Future)

> **Scope:** `QA & Verification Gates` | **Last Harmonized:** `2027-01-01` | **Master Board:** `docs/PROJECT_ROADMAP.md`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - `frontend-qa.yml`, `frontend-qa-triage.yml`, `npm run test:triage`, `verify:netlify`, and `/__forms.html` retired (PRs #9, #11 & #12) | - Single `@v7` workflow `.github/workflows/cloudflare-deploy.yml` (Node 24 actions, `node-version: 22`, `package-manager-cache: false`) running all 8 gates; smoke assertions verify `OBS-01` Sticky Q1 `<olon-about-orbit>` & `OBS-02` 3-tile `<olon-category-gateway>` (zero `id="work"`) | - Manual `375×812` & desktop visual QA of Cloudflare Preview for PR #15 (`OBS-01` sticky Q1 + disclosure, `OBS-02` `--p` scroll kinematics & reduced motion) |

This document records the automated test suites, static audits, live browser checks, and release gates that validate every build of **ΩΛΟΝ 502**.

---

## 1. Automated Verification Commands

The single GitHub Actions workflow `.github/workflows/cloudflare-deploy.yml` runs all checks below for pull requests targeting `main`, pushes to `main`, `repository_dispatch` (`wordpress-content-updated`), and `workflow_dispatch`:

```powershell
# 1. Astro & TypeScript diagnostics (must be 0 errors, 0 warnings)
npx astro check

# 2. Clean production build (Cloudflare Workers + Static Assets)
npm run build

# 3. Cloudflare ASSETS-only, zero-form, and 3 MiB Worker bundle audit
npm run verify:cloudflare

# 4. Form-free direct contact invariants (mailto:fotispastrakis@gmail.com)
npm run test:contact

# 5. Google Drive ingestion privacy and publication-boundary tests
npm run test:wlon

# 6. Greek diacritic and final-sigma folding unit tests
npm run test:search

# 7. SEO Option A & unified search index gates
npm run verify:seo

# 8. Content, i18n, links, asset budgets, and 9-file documentation canon audit
node ./scripts/run-qa-audit.mjs
```

Additional local-only helper:
```powershell
# Full build + Cloudflare pre-flight + 36-route HTTP smoke test
npm run verify

# Local offline static preview server
node ./scripts/preview-dist.mjs --port 4323
```

---

## 2. Test Suites & Coverage Matrix

### 2.1 Form-Free Direct Contact Invariants (`npm run test:contact` / `scripts/verify-contact-security.mjs`)
Verifies 5 invariant groups against `src/`, `public/`, `wrangler.jsonc`, and built `dist/`:
1. All retired form, mail, CSRF, Turnstile, and `/thank-you` files are absent from `src/` and `dist/`.
2. Zero `challenges.cloudflare.com`, `turnstile`, `ContactDispatchForm`, `NewsletterDispatchForm`, `/api/{contact,newsletter,csrf}`, or `send_email` references exist in `src/`, `public/`, or `wrangler.jsonc`.
3. `public/_headers` and `src/middleware.ts` omit `challenges.cloudflare.com` and enforce `form-action 'none'`.
4. `mailto:fotispastrakis@gmail.com` + progressive-enhancement copy button (`data-copy-email` + `aria-live="polite"`) render cleanly across Greek (`/`, `/about`, `/contact`, `/press`) and English (`/en`, `/en/about`, `/en/press`) routes.
5. Zero Turnstile or retired API route leaks across all `94` built HTML pages.

### 2.2 Google Drive Ingestion Privacy Tests (`npm run test:wlon`)
7 unit tests confirming `unpublished` entries stay out of repository MDX and manifests (even with `--all`), published entries import cleanly, published entries cannot silently downgrade to `unpublished`/`draft_ignore`, and unrelated GitHub workflows are not flagged as WLON conflicts.

### 2.3 Greek Search Folding Tests (`npm run test:search`)
8 unit tests covering monotonic Greek accents, dialytika, polytonic Greek Extended characters, iota subscript, final/uppercase/lunate sigma folding, tokenization, bilingual haystack building, accent-preserving HTML-escaped highlighting, and UTF-16 safe snippets.

### 2.4 Build, Cloudflare Pre-Flight & Local Smoke Test (`npm run verify`)
1. **`npm run build` (`astro build`):** Compiles `94` static HTML pages, `32` `1200×630` OG PNG cards, `@astrojs/cloudflare` Worker (`dist/_worker.js/index.js`), and unified `/api/search-index.json` (`78` items) with `0` errors.
2. **`npm run verify:cloudflare` (`scripts/verify-cloudflare-ready.mjs`):** Validates `wrangler.jsonc` (`ASSETS`-only, zero `send_email`/KV/Images/account/zone IDs), `public/_headers` (`form-action 'none'`, `TDM-Policy: https://olon502.com/terms`), `public/_redirects`, `public/.assetsignore`, no-op `netlify.toml` redirect stub, `dist/` routes & OG PNGs, zero retired API modules (`pages/api/{contact,newsletter,csrf}.astro.mjs`), `lru-cache` session driver, zero runtime refs to `css-what`/`domutils`/`satori`/`@resvg/resvg-js`, Worker gzipped size `< 3 MiB`, WordPress bundles, and 9-file `docs/` canon.
3. **`npm run verify:local` (`scripts/preview-dist.mjs --smoke-test`):** Probes **36 live routes** (including `/posts` → `301 /publications`, `/press`, `/en/press`, `/privacy`, `/cookies`, `/terms`, `/.well-known/tdmrep.json`, `/og/*.png`, `/rss.xml`, `/robots.txt`, `/sitemap-index.xml`, and unknown route returning `404`).

### 2.5 SEO & QA Audits (`npm run verify:seo`, `node ./scripts/run-qa-audit.mjs`)
- **`verify:seo` (`36/36`):** Greek `<head>` parity, `/en` single-locale parity (`data-lang-el=0`), partial reciprocal `hreflang`, zero `.html` canonical leaks, dual-DOM `[data-lang-en]` quarantine, sitemap Hygiene (`34` URLs), unified `/api/search-index.json` (`78` items, excludes `/press` & legal routes), 4-layer TDM signals, `32` valid `1200×630` OG PNGs, and draft-leak scan.
- **`run-qa-audit.mjs` (`23/23`):** `220/220` i18n key parity (`el.json` ↔ `en.json`), `155` `data-i18n*` keys resolved across `50` `.astro` files, `94` HTML pages clean, `18` valid JSON-LD blocks, `0` dropdown triggers, `10` RSS `<item>`s, asset budgets (`106.8 KB` CSS, `132.7 KB` JS, `235.5 KB` WOFF2, `10.3 KB` SVG, `1833.3 KB` OG PNGs), `public/_headers` caching/security headers, and 9-file `docs/` canon.

---

## 3. Manual Browser E2E Matrix (`1440×900` & `390×844`)

| Area | Desktop (`1440×900`) | Mobile (`390×844`) | Status |
| :--- | :--- | :--- | :--- |
| **Header & `#BREAD`** | `76.77px` height, centered Search/Contact pills, `ΜΕΝΟΥ` pill, zero `#BREAD` on Home | Single-row header (`68.76px`), `0px` horizontal overflow | PASS |
| **Orbital Menu Overlay** | 5 symmetric pentagon nodes, icon-only close orb, `EL/EN` + `Light/Dark` dock | Compact symmetric orbit, `0px` horizontal overflow | PASS |
| **4-Stage Hero & 3-Craft Tiles** | Circles → particles → 40 symbols → content; `10:16` craft tiles | Same timing; `4:3` craft tiles | PASS |
| **Direct Contact Block** | `mailto:fotispastrakis@gmail.com` + progressive copy button + `aria-live="polite"` | Responsive wrap, zero horizontal overflow | PASS (automated) |
| **EU GDPR Cookie Notice & Shadow CSP** | `#gdpr-cookie-bar` `<= 5%` viewport area, `form-action 'none'`, zero Turnstile | `<= 5%` viewport area, zero overflow | PASS |
