# QA & Verification Handbook (`ΩΛΟΝ 502`)

This document records the automated test suites, static audits, live browser E2E checks, and release gates that validate every build of **ΩΛΟΝ 502**.

---

## 1. Automated Verification Commands

The GitHub Actions workflow `.github/workflows/frontend-qa.yml` runs the automated
checks below for pull requests targeting `main` and pushes to `main`. To reproduce
the same automated checks locally, run:

```powershell
# 1. Hardened Contact Form Security Suite
node ./scripts/verify-contact-security.mjs

# 2. Google Drive ingestion privacy and publication-boundary tests
npm run test:wlon

# 3. Greek diacritic and final-sigma folding unit tests
npm run test:search

# 4. Failed-CI triage summary tests
npm run test:triage

# 5. Full Production Build + Netlify Pre-Flight + 31-Route Live HTTP Smoke Test
npm run verify

# 6. SEO Option A & unified search index gates
npm run verify:seo

# 7. Content, i18n, links, asset budgets, and documentation audit (after the build)
node ./scripts/run-qa-audit.mjs
```

For manual browser checks against the production preview:

```powershell
node ./scripts/preview-dist.mjs --port 4323
```

The workflow uses Node.js 22, read-only repository contents permission, and no
deployment credentials or production secrets. Superseded runs for the same PR
or branch are cancelled. The browser matrix in section 3 remains manual; this
workflow does not claim visual, viewport, or interaction coverage. A live hosted
QA run and a failure-comment test still need to confirm repository Actions
settings after these workflows are merged.

---

## 2. Test Suites & Coverage Matrix

### 2.1 Contact Form Security Suite (`scripts/verify-contact-security.mjs`)
Executes 11 handler assertions against `csrf.mts` and `contact.mts`:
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

### 2.2 Google Drive Ingestion Privacy Tests (`npm run test:wlon`)
Executes importer and Phase 0 scope tests to ensure `unpublished` entries are
never emitted to repository MDX or the content manifest (including when
`--all` is supplied), published entries still import, published statuses cannot
be silently removed, and unrelated GitHub workflows are not treated as WLON
conflicts by path alone.

### 2.3 Failed-CI Triage Summary (`npm run test:triage`)
The separate `.github/workflows/frontend-qa-triage.yml` listens only for failed
`Frontend QA` pull-request runs. It finds the single open PR matching the run's
exact head commit and default branch, then posts or updates one run-ID-marked
comment with failed job/step names, known local reproduction commands, and a
link to the full logs. It checks the most recent 100 PR comments for an existing
marker. This bounded lookup and same-run concurrency reduce duplicates but do
not provide an atomic upsert; an overlapping delivery or older comment outside
the lookup window may still create a duplicate. It does not post log excerpts,
infer root cause, rerun checks, edit code, or comment on push runs. The first
hosted failure remains to be verified after merge.

### 2.4 Build, Netlify Pre-Flight & Local Smoke Test (`npm run verify`)
1. **`npm run build` (`astro build`):** Compiles all `96` static HTML pages, `32` `1200×630` OG PNG cards, `@astrojs/netlify` SSR bundle, CSS/JS chunks, and unified `/api/search-index.json` with `0` errors (Pagefind and `src/pages/posts/` retired).
2. **`npm run verify:netlify` (`scripts/verify-netlify-ready.mjs`):** Validates `netlify.toml` (including `/posts` → `/publications` and `/posts/:slug` → `/publications/:slug` `301` redirects), required static pages (including `/about/olon`, `/about/origin-philosophy`, `/press`, `/en/press`, `/privacy`, `/cookies`, `/terms`), `dist/api/search-index.json`, `dist/og/*.png` (including `/og/press.png` & `/og/en/press.png`), absence of `dist/pagefind/` and `dist/posts/`, `__forms.html`, `rss.xml`, `robots.txt`, `sitemap-index.xml`, `.netlify/v1/` SSR bundle, and portable WordPress bundles.
3. **`npm run verify:local` (`scripts/preview-dist.mjs --smoke-test`):** Probes **37 live routes** (`/`, `/posts` → `301 /publications`, `/posts/fota-kamera-pame` → `301 /publications/fota-kamera-pame`, `/poems`, 4 poem slugs, `/publications`, 2 publication slugs, `/other-arts`, `/other-arts/photography`, 500px & archival photo slugs, music slug, `/contact`, `/search`, `/api/search-index.json`, `/categories`, `/about`, `/about/olon`, `/about/origin-philosophy`, `/press`, `/en/press`, `/privacy`, `/cookies`, `/terms`, `/.well-known/tdmrep.json`, `/og/poems/eterofotoi-ilioi.png`, `/og/press.png`, `/rss.xml`, `/robots.txt`, `/sitemap-index.xml`, `/__forms.html`, plus `/non-existent-route-502` returning `404`).

### 2.5 Content, i18n, Asset Budget & Integrity Audit
Verified across all `96` built HTML files in `dist/`:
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


---

## 4. Button Material, Forms and Media Checks (current release)

### 4.1 Global buttons (75% neumorphism / 25% glassmorphism)
Checked in Light and Dark at `1440×900` and `390×844` (see [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) for the spec and measured contrast):

| Area | Expectation | Result |
| :--- | :--- | :--- |
| Header pills, hero CTAs, `#loop`, footer buttons, Home `.state` buttons | Tactile raised surface, legible text in both themes, including the fixed-dark footer and the inverted `.state` panel | Pass |
| Orbital menu | 5 nodes, close orb, hub icons, recessed `EL\|EN` and `Light\|Dark` tracks with a raised active option | Pass |
| `/search` facet pills, `/about` Double Diamond tabs | Selected state reads as concave inset with high-contrast ink | Pass |
| Keyboard focus | Visible outer `:focus-visible` ring outside the shadows | Pass (`#orbital-menu-trigger`) |
| GDPR capsule | Stays ≤ 5% of viewport; Necessary and Accept have equal size | Pass by CSS cap (bar hidden after consent in the test profile) |
| Mobile | No clipping or horizontal overflow on `/`, `/other-arts`, `/about#contact`, `/search` | Pass (0px overflow) |
| Contrast | Text ≥ 4.5:1 and borders ≥ 3:1 for rest, pressed, CTA, disabled in both themes | Pass (computed from tokens, 3.29:1 minimum border) |

### 4.2 Forms
- `/about#contact` (`olon-contact`): frozen (`disabled`, dashed border, lock icon) → ready after valid fields plus the ≈ 3s dwell → `aria-busy` while submitting → success message and reset. In the local preview, `POST /.netlify/functions/contact` returns `200` and `POST /__forms.html` returns `200`.
- `/` (`quiet-dispatch`): frozen → ready → `POST /__forms.html` `200` → success message and reset.
- A stale preview process once returned `400` for `olon-contact` because it predated the emulator update. Restart the preview server (`node ./scripts/preview-dist.mjs --port 4323`) after editing it.

### 4.3 `/other-arts#music` SoundCloud stack
| Case | Expectation | Result |
| :--- | :--- | :--- |
| No consent | Facade above the chamber cards; no iframe; zero requests to `soundcloud.com` / `sndcdn.com`; stage height ≥ 300px | Pass (EL/EN, Light/Dark, both viewports) |
| Facade button | Iframe appears in place without reload with the exact `src`, `height="300"`, `allow`, `loading="lazy"`, bilingual `title`; consent stored | Pass |
| Reload with consent | Iframe loads automatically | Pass |
| Cookie dialog | Enable → live iframe; disable + reload → facade, zero SoundCloud requests | Pass |
| Layout | One column, no horizontal overflow, craft tiles intact, `#music` heading clear of the sticky header | Pass |
| CSP / console | Zero parent-page CSP reports and console errors | Pass |

Note: the facade button works once the page script has hydrated; a click made before that does nothing.

### 4.4 Documentation canon
`docs/` must contain exactly the nine canonical files. The repository root
allows `README.md` for the public overview and `AGENTS.md` for always-on coding
agent instructions; the latter is not part of the public documentation canon.
No active document may reference a retired documentation filename (the list is
kept in `.agent/rules/docs-steward.md`). The canonical-file checks run in
`scripts/verify-netlify-ready.mjs` and `scripts/run-qa-audit.mjs`.

### 4.5 Current automated counts
`verify-contact-security.mjs`: 11 assertions. `npm run test:wlon`: 7 content
intake safety tests. `npm run test:search`: 8 Greek diacritic/final-sigma
folding, highlighting, and snippet tests. `npm run test:triage`: 9 failed-run
selection/comment tests. `npm run verify`: 96 HTML pages, 32 OG PNGs (`1829.1 KB`
total, max `63.9 KB`), 37 smoke routes (including `/press`, `/en/press`,
`/og/press.png`, `/posts` → `301 /publications` and `/posts/fota-kamera-pame` →
`301 /publications/fota-kamera-pame`), unified `/api/search-index.json`
(`120.1 KB` raw / `31.0 KB` gzip / `25.3 KB` brotli across 78 items; `/press`,
`/en/press`, and legal routes explicitly excluded; Pagefind retired).
`npm run verify:seo`: 36 passed, 0 failed (`34` sitemap URLs incl. `/press` &
`/en/press`, `dist/posts/` absent, zero `data-pagefind*`, zero `.html` leaks,
reciprocal `hreflang` on `/`↔`/en`, `/about`↔`/en/about`, `/press`↔`/en/press`).
QA audit (`scripts/run-qa-audit.mjs`): 23 checks, 233 matching i18n keys per
language (185 distinct keys across 52 `.astro` files), 78 search items, 18
JSON-LD blocks, 10 RSS items, 34 sitemap URLs. WLON Google Drive 4-phase
pipeline (`npm run wlon:p0`, `npm run wlon:p1`, `scripts/wlon-phases.mjs`,
`npm run wlon:fetch`, `npm run wlon:ingest`): 12 MDX entries tracked in
`content-manifest.lock.json` (11 published including `ekdidomenos`, 1 legacy
unpublished entry still tracked in Git). New unpublished entries remain in the
Drive source and are not written into the public repository by the importer.

## 5. WordPress Backend QA

The headless backend was audited on 2026-12-08 (static, security and live Docker checks); results and the defects fixed are summarized in [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md) (section 10). Re-run with `npm run wp:verify` and `npm run wp:verify:be03` when the WordPress bundle changes.
