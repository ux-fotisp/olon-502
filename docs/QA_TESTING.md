# QA & Verification Handbook (`ΩΛΟΝ 502`)

This document records the automated test suites, static audits, live browser E2E checks, and release gates that validate every build of **ΩΛΟΝ 502**.

---

## 1. Automated Verification Commands

Run all three verification layers before any production release or push:

```powershell
# 1. Hardened Contact Form Security Suite (10 attack & delivery vectors)
node ./scripts/verify-contact-security.mjs

# 2. Full Production Build + Netlify Pre-Flight + 28-Route Live HTTP Smoke Test
npm run verify

# 3. Local Production Preview Server (emulates dist/, Pagefind, CSRF/Contact & 500px proxy)
node ./scripts/preview-dist.mjs --port 4323
```

---

## 2. Test Suites & Coverage Matrix

### 2.1 Contact Form Security Suite (`scripts/verify-contact-security.mjs`)
Executes 10 live handler assertions against `csrf.mts` and `contact.mts`:
- `GET /.netlify/functions/csrf` returns `200` with `HttpOnly; Secure; SameSite=Strict` cookie.
- Missing CSRF cookie/header → `403`.
- Tampered/mismatched CSRF token → `403`.
- Untrusted `Origin` header → `403`.
- Invalid/fake Cloudflare Turnstile token → `400 (TURNSTILE_FAILED)`.
- Populated honeypot (`website_url`) → `400`.
- Sub-3-second instant form submission → `400`.
- CRLF injection in email/subject → `400`.
- `<script>` XSS payload → HTML-escaped, CRLF stripped, recipient locked to `fotispastrakis@gmail.com`.
- 4th rapid submission from same IP → `429 Too Many Requests` with `Retry-After: 900`.
- Valid verified submission → `200` with bilingual `EN` & `EL` confirmation.

### 2.2 Build, Netlify Pre-Flight & Local Smoke Test (`npm run verify`)
1. **`npm run build` (`astro build && pagefind --site dist`):** Compiles all `89` static HTML pages, `@astrojs/netlify` SSR bundle, CSS/JS chunks, and Pagefind WASM search index with `0` errors.
2. **`npm run verify:netlify` (`scripts/verify-netlify-ready.mjs`):** Validates `netlify.toml`, required static pages, `__forms.html`, `rss.xml`, `robots.txt`, `sitemap-index.xml`, `.netlify/v1/` SSR bundle, and portable WordPress bundles.
3. **`npm run verify:local` (`scripts/preview-dist.mjs --smoke-test`):** Probes **28 live routes** (`/`, `/posts`, `/poems`, 4 poem slugs, `/publications`, 2 publication slugs, `/other-arts`, `/other-arts/photography`, 500px & archival photo slugs, music slug, `/contact`, `/search`, `/api/search-index.json`, `/categories`, `/about`, `/rss.xml`, `/robots.txt`, `/sitemap-index.xml`, `/__forms.html`, `/pagefind/pagefind.js`, plus `/non-existent-route-502` returning `404`).

### 2.3 Content, i18n, Asset Budget & Integrity Audit
Verified across all `89` built HTML files in `dist/`:
- **i18n Parity:** Full 1:1 key parity verified between `src/i18n/el.json` and `src/i18n/en.json`; zero empty values; all `data-i18n*` attributes resolve in both locales.
- **Search Index & Taxonomy Hygiene:** `dist/api/search-index.json` indexes all domain items (`POEM`, `PUBLICATION`, `MUSIC_WORK`, `PHOTOGRAPHY_WORK`, `OTHER_CRAFT`, `ABOUT`) with 100% resolvable URIs; zero `ISBN`, `σελ.`/`pp`, or `Δοκίμιο`/`Essay` markers emitted on publications/posts.
- **Link & Asset Hygiene:** `0` broken internal links, images, CSS, or JS references; `0` secrets in `dist/_astro/`; valid JSON-LD structured data blocks, RSS `<item>` entries, and sitemap URLs.
- **IA & Accessibility Invariants:** `0` dropdown triggers (`aria-haspopup="menu" = 0`); 5 orbital nodes + Search/Contact below `Φ` on every page; self-hosted `GFS Neohellenic` Greek & Latin subsets emitted; all photography and craft assets use explicit aspect containers (`10:16` desktop / `4:3` mobile on `/other-arts`).

---

## 3. Browser E2E Verification Matrix (`1440×900` & `390×844`)

| Area | Desktop (`1440×900`) | Mobile (`390×844`) | Status |
| :--- | :--- | :--- | :--- |
| **Figma `Main-Page-Rev-1` Header (`104:1451`)** | `76.77px` height, left `38×38` Orbital `Φ`, centered icon-only Search & Contact pills (`0.006px` center delta), right `Group 55` + `ΜΕΝΟΥ` pill, zero `#BREAD` on Home | Single-row header (`68.76px`), `0px` horizontal overflow, zero clipping | PASS |
| **Subpage `#BREAD` Navigation** | Orbital `Φ` + Back button + bilingual breadcrumb trail alongside Search/Contact/`ΜΕΝΟΥ` with zero overlap | Compact Back icon button + single-row controls, `0px` horizontal overflow | PASS |
| **Scroll Auto-Hide (`> 150vh`)** | Gains `.is-scroll-hidden` past `150vh` downward scroll; reveals on scroll-up or `focusin` | Same behavior verified | PASS |
| **Orbital Menu Overlay** | 5 symmetric pentagon nodes, reduced icon-only top-right `✕` orb (`3.4rem`), Search & Contact icon circles below `Φ`, `EL/EN` + `Light/Dark` dock | Compact symmetric orbit (`min(74vw, 286px)`), reduced `✕` orb (`2.32rem`), `0px` horizontal overflow | PASS |
| **4-Stage WOW Hero Timeline** | Circles → 36 external particles → 40 symbols → Hero content (`g.phi` hidden until Stage 4, zero top-left flash); expanded below-the-fold negative space (`~173px` section padding) | Same Stage-4 timing verified (`~113px` section padding), `0px` horizontal overflow | PASS |
| **3-Craft `/other-arts` Tiles** | 3 tiles (`Ήχος`, `Εικόνα`, `Λοιπά`) at `10:16` (`374.04 × 598.46px`, ratio `0.6250`) with monochrome SVG backdrops | 3 tiles at `4:3` (`326.03 × 244.52px`, ratio `1.3334`), mobile buttons wrap cleanly (`0px` overflow) | PASS |
| **Faceted `/search` + Ledger** | Separated **Tags**, **Categories**, **Through Time** sparks; `0` `.resonance-strip` & `0` `aside.preview-stage`; inherited `#journal` Ledger; crisp active card title contrast | Responsive stacked facets & clean ledger | PASS |
| **Landscape Double Diamond (`/about`)** | Left-to-right `stroke-dashoffset` sync across Phases I–IV, keyboard `ArrowLeft`/`ArrowRight`, `EL ↔ EN` switching | Vertical stacked `◇` over `◇`, zero CLS | PASS |
| **Custom 500px Photography Gallery** | 55 `@Sipno` photos + EXIF lightbox + category/camera filters + live search | Responsive grid, zero overflow | PASS |
| **Contact & Subscribe Forms** | Frozen dashed submit → unfrozen solid submit on valid RFC email + mandatory fields + `3s` dwell; Adverse-Action `REF` fallback + copy/mailto; `POST /.netlify/functions/contact` returns `200` | Full touch ergonomics & clear status feedback | PASS |
| **EU GDPR Cookie Notice & Shadow CSP** | `#gdpr-cookie-bar` height `38px` (`<= 5%` viewport area), equal-prominence Necessary/Accept, modal + footer withdrawal; `0` `Content-Security-Policy-Report-Only` console violations | `<= 5%` viewport area (`<= 16,458 px²` on `390×844`), zero overflow | PASS |
| **Console & Network Hygiene** | `0` console errors, `0` failed local HTTP requests | `0` console errors, `0` failed local HTTP requests | PASS |
