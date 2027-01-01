# Project Roadmap — Olon 502 (`olon502.com`)

## Temporal Status Board (Past / Present / Future)

> **Scope:** `Master Cross-Functional Roadmap` | **Last Harmonized:** `2027-01-01` | **Master Board:** `Self (Canonical Anchor)`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - **PRs #1–#8:** Core WordPress schema, `WPGraphQL`, `/about/[slug]`, `/privacy` & `/cookies`, SEO Option A (`verify:seo`), Pagefind retired (`284f609`) | - **Cloudflare Workers + Static Assets (`ASSETS`-only):** `wrangler.jsonc` (`workers_dev: false`, `preview_urls: true`, `run_worker_first: false`, `nodejs_compat`, `lru-cache` session driver) | - **Optional:** Hosted WordPress Admin activation (`WP_GRAPHQL_URL`, `CMS_502_PREVIEW_SECRET`, `CMS_502_GITHUB_DISPATCH_TOKEN`) |
| - **PR #9 (`ac3f498`):** Phase 0A/0B (`/press`, `/en/press`, `/terms`, 4-layer TDM, 32 OG PNGs, `PairedDepthBand`, `/posts` retirement), Cloudflare migration, and full removal of forms, Turnstile, CSRF & `send_email` | - **Form-free direct contact:** `DirectContactBlock.astro` (`mailto:fotispastrakis@gmail.com` + progressive copy button + `/rss.xml`), CSP `form-action 'none'` | - **Pre-launch polish:** Enforcing CSP after live report review; pause `wlon.netlify.app` auto-publishing before removing legacy `netlify.toml` stub |
| - **PR #10 (`d3931b9`):** Migration reference cleanup & `class-jamstack-sync.php` rename | - **Single `@v7` CI workflow:** `.github/workflows/cloudflare-deploy.yml` (Node 24 actions, `node-version: 22`, `package-manager-cache: false`, all 8 gates + `repository_dispatch`) | - **Backlog:** Additional SoundCloud embeds, Figma 75/25 button material sync, Astro 5 → 6.x evaluation |
| - **PR #11 (`e8804b2`):** Deleted `frontend-qa.yml`, `frontend-qa-triage.yml`; upgraded actions to `@v7` | - **13-doc Kanban harmonization:** All 9 `docs/*.md` + `README.md` + `AGENTS.md` + `.agent/rules/docs-steward.md` + `wordpress/README.md` aligned | - |
| - **PR #12 (`258dbd3`):** Fixed 8 `CMS_502_Netlify_Sync::` calls → `CMS_502_Jamstack_Sync::`, removed orphaned `test:triage`, cleaned stale Netlify code refs | - **Canonical WLON catalog (PR #14):** `about` (1), poems (8 published; `choris-titlo` tracked as `unpublished`), publications (3 published incl. `o-syllogikos-mas-karkinos`), `33` OG PNGs, `79` search items, `96` HTML pages; non-document WP fixtures replaced | - |
| - **PR #13 (`adcb510`):** Harmonized 13 docs to Past/Present/Future Kanban and locked `workers_dev: false` with `preview_urls: true` | - **`OBS-01` & `OBS-02` (PR #15):** Mobile About Sticky Q1 + Progressive Disclosure (`<olon-about-orbit>`, `< 768px`) and Section `02` 3-Tile Orbital Triptych (`<olon-category-gateway>`, replacing deleted `id="work"`) | - |
| - **PR #14 (`d422d24`):** Promoted `o-syllogikos-mas-karkinos` to `published`, reconciled canonical catalog, and replaced non-document WP starter fixtures | - **Legacy stub preserved:** `netlify.toml` is a no-op `301` redirect host (`wlon.netlify.app` → `https://olon502.com/:splat`, `publish = "public"`) | - |

**Document Role:** Authoritative Cross-Functional Delivery Roadmap (BackEnd · FrontEnd · Design · QA)
**Target Release:** `v1.0` Public Launch (`ux-fotisp/olon-502` on **Cloudflare Workers Free (`ASSETS`-only)** + optional Headless WordPress)
**Source Baseline:** PRs #1–#14 merged; active Wave 3 PR #15 (`feat/obs-01-obs-02`)

---

## 1. Executive PM Summary & Project Health Snapshot

| Health Dimension | Status | Current Assessment |
| :--- | :--- | :--- |
| **Overall MVP Completion** | **~90% Complete (Green)** | Cloudflare Workers + Static Assets (`ASSETS`-only, `workers_dev: false`, `preview_urls: true`), form-free direct email contact, 32 OG PNGs, `/press`, `/terms`, 4-layer TDM, lazy JSON search, and single `@v7` CI workflow are live on `main`. |
| **Remaining `v1.0` Scope** | **Pre-launch Cutover** | PR #14 merged canonical WLON catalog (`o-syllogikos-mas-karkinos` promoted, WP starter fixtures replaced). Active PR #15 ships `OBS-01` (Mobile About Orbit) & `OBS-02` (Category Gateway). Remaining: manual Cloudflare/GitHub cutover verification, CSP enforcement review, and optional hosted WordPress Admin. |
| **Monthly Run-Rate Budget** | **\$0.00/mo (Strict Free Tier)** | Cloudflare Workers Free (`$0.00`, `ASSETS`-only), static `/api/search-index.json` (`$0.00`), direct `mailto:` contact (`$0.00`), GitHub Actions public repo (`$0.00`), and optional local/free-VPS WordPress (`$0.00`). |
| **Primary Schedule Gate** | **Design → FrontEnd → Integration** | `FE-01`, `FE-02`, and `FE-03` depend directly on `DS-01`..`DS-03`; cloud QA (`QA-01`..`QA-03`) gates on `BE-02`..`BE-04` and `FE-04`. |

### Critical-Path & Cross-Team Dependency Graph

```mermaid
flowchart LR
  subgraph M1["M1: Backend Verification and Design Direction"]
    BE01["BE-01: Live Docker npm run wp:verify"]
    DS01["DS-01: Home Visual Art-Direction"]
    DS02["DS-02: About Editorial Layout"]
    DS03["DS-03: SVG Symbol Curation and SVGO"]
  end

  subgraph M2["M2: Frontend Craft and Cloud Provisioning"]
    DS04["DS-04: Typography, Contrast and OG Art"]
    FE03["FE-03: Astro Symbol Components (< 4 KB)"]
    FE01["FE-01: Bespoke Home (index.astro)"]
    FE02["FE-02: Bespoke About (about.astro)"]
    FE05["FE-05: WOFF2 Fonts and og-default.png"]
    BE02["BE-02: Cloud WordPress Host and Zips"]
    FE04["FE-04: Netlify Import, Env and Forms"]
  end

  subgraph M3["M3: Integration, Content and Webhooks"]
    BE03["BE-03: Settings -> Jamstack 502 Wiring"]
    BE04["BE-04: Launch Content and Initial Backup"]
    QA01["QA-01: WP to Astro Build and Media Mirror"]
    QA02["QA-02: Live Preview and Publish Loop"]
    QA03["QA-03: Netlify Forms and Honeypot Audit"]
  end

  subgraph M4["M4: Final Quality Gate and v1.0 Go-Live"]
    QA04["QA-04: WCAG 2.2 AA and Mobile Verse Audit"]
    QA05["QA-05: Lighthouse >= 98 and robots.txt"]
    LAUNCH["v1.0 Production Launch"]
  end

  DS01 --> DS02
  DS01 --> FE01
  DS02 --> FE02
  DS03 --> FE03
  FE03 --> FE01
  FE03 --> FE02
  DS01 --> DS04
  DS02 --> DS04
  DS04 --> FE05

  BE01 --> BE02
  BE02 --> FE04
  BE02 --> BE03
  FE04 --> BE03
  BE03 --> BE04

  BE04 --> QA01
  FE04 --> QA01
  BE03 --> QA02
  FE04 --> QA02
  FE04 --> QA03

  FE01 --> QA04
  FE02 --> QA04
  FE03 --> QA04
  FE05 --> QA04
  FE01 --> QA05
  FE02 --> QA05
  FE05 --> QA05
  QA01 --> QA05

  QA01 --> LAUNCH
  QA02 --> LAUNCH
  QA03 --> LAUNCH
  QA04 --> LAUNCH
  QA05 --> LAUNCH
```

---

## 2. Pillar 1 — BackEnd (`wordpress/` & Headless CMS Hosting)

### 2.1 Completed Baseline (Chunks 1–2)

- [x] **Core Plugin (`wordpress/plugins/cms-502-core/`):**
  - Registered `poem` Custom Post Type (`class-cpt-poems.php`) alongside prose `post`, sharing thematic `category` terms.
  - Implemented `Post.postFields` (`readingTimeMins` auto-computed at ~200 wpm, `isFeatured`), `Poem.poemFields` (`epigraph`, `compositionNote`, `audioUrl` media picker, `preserveWhitespace`, `isFeatured`), and `Category.categoryFields` (`accentToken` enum: `neutral`, `terracotta`, `sage`, `slate`, `ink` via `CMS_502_Content_Meta::ACCENT_TOKENS`; `totalEntriesCount`).
  - Added semantic singleton fields for `RootQuery.cms502HomePage` (`heroHeadline`, `heroSubheadline`, `whatThisIs`, `howItStarted`, `primaryCtaLabel`, `primaryCtaPath`, `curatedEntryIds`/`curatedEntries`, `extraContent`) and `RootQuery.cms502AboutPage` (`title`, `leadStatement`, `content`, `featuredImageUrl`, `featuredImageAlt`, `colophonNote`).
  - Built `class-studio-ux.php` (calm **502 Writing Studio** dashboard widget, Comments/pingbacks/XML-RPC disabled, WP version headers stripped, nonce + capability sanitization).
  - Built `class-jamstack-sync.php` (`cms_502_settings`, PHP `shutdown`-dispatched GitHub `repository_dispatch` with a 15s cooldown transient, Admin Bar **⚡ Publish Site** trigger) and `class-graphql-api.php` (internal Gutenberg permalink normalizer, unified `cms502Entries`, passwordless `cms502DraftPreview(id, token)` using constant-time `hash_equals()` and `wp_get_post_autosave()`).
- [x] **Headless Theme (`wordpress/themes/cms-502-headless/`):**
  - Configured `theme.json` + `editor-style.css` literary serif canvas hiding 60+ legacy Gutenberg widget blocks, plus `index.php` 302 `Headless Public Redirect` for logged-out visitors.
- [x] **Packaging, Verification & Backup Scripts (`wordpress/`):**
  - Created `wordpress/docker-compose.yml` + `wordpress/scripts/bootstrap-wp.sh`, `wordpress/graphql-queries.graphql`, POSIX-clean `.NET ZipArchive` bundler `package-zips.ps1` (`npm run wp:package` → `wordpress/dist-zips/cms-502-core.zip` & `cms-502-headless.zip`), `verify-graphql.ps1` (`npm run wp:verify`), `backup-content.ps1` (`npm run wp:backup` exporting `database.sql`, `content.wxr.xml`, `uploads.tar.gz`), and `restore-content.ps1`.

### 2.2 Needed for `v1.0` Launch

| ID | Task | Priority | Dependencies | Target Files / Systems | Definition of Done |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BE-01** | Live Docker `npm run wp:verify` Sign-Off | **DONE** | Docker Desktop running | `wordpress/docker-compose.yml`, `wordpress/scripts/verify-graphql.ps1`, `docs/BACKEND_ARCHITECTURE.md` | **DONE (`2026-12-08`):** `docker compose up -d` completed `wp-setup` cleanly; `npm run wp:verify`, XML-RPC `403`, scoped CORS, link normalization, live WP→Astro `npm run verify`, and `wp:backup`/`restore` round-trip passed 100% (see `docs/BACKEND_ARCHITECTURE.md`). |
| **BE-02** | Provision Cloud WordPress Host (**Mode B: Always-Free VPS**) | **P0 *(IaC Ready)*** | `BE-01` | `wordpress/docker-compose.prod.yml`, `wordpress/Caddyfile`, `wordpress/scripts/vps-provision.sh`, Cloud VPS | **IaC & Caddyfile Validated (`2026-12-10`):** Production Docker Compose + Caddy 2 HTTPS overlay, UFW/swap VPS provisioner, and `.env.prod.example` built & validated locally (`caddy validate` + `docker compose config`). **Cloud Gate:** Point `cms.<yourdomain>` DNS to your Always-Free Ubuntu VPS and run `sudo bash ./wordpress/scripts/vps-provision.sh`. |
| **BE-03** | Configure Production **Settings → Jamstack 502** | **P0 *(Automation & Netlify Site Ready)*** | `BE-02`, `FE-04` | `wordpress/scripts/configure-jamstack.ps1`, `wordpress/scripts/verify-be03.ps1`, Netlify UI | **Automation & Checks Passed (`2026-12-10`):** `npm run wp:configure` & `npm run wp:verify:be03` passed; Netlify project `olon-502` (`e7bb2272-1602-4afc-854e-a40ae44410fd`) provisioned with `CMS_502_PREVIEW_SECRET` & Forms enabled. **Remaining Cloud Gate:** Create the **WordPress 502 Publish** Build Hook in Netlify UI (`Build hooks`) and apply hook URL + secret to Mode B VPS. |
| **BE-04** | Author Real `v1.0` Launch Content & Capture Baseline Backup | **P0** | `BE-02`, `BE-03` | WordPress `wp-admin` Writing Studio, `wordpress/scripts/backup-content.ps1`, `wordpress/backups/` | Starter/placeholder items replaced with real launch **Home** fields (`heroHeadline`, `heroSubheadline`, `whatThisIs`, `howItStarted`, `primaryCtaLabel`, `primaryCtaPath`, `curatedEntries`), **About** fields (`leadStatement`, body, `featuredImage`, `colophonNote`), initial **Categories** with intentional `accentToken` assignments, and launch **Posts** & **Poems** (including verified `epigraph`, `compositionNote`, and optional `.mp3`/`.m4a` `audioUrl`). Initial snapshot captured via `npm run wp:backup` (`database.sql`, `content.wxr.xml`, `uploads.tar.gz`). |

### 2.3 Post-`v1.0` Backlog

* **`BE-05` — Declarative Extra Writing Rooms & Scheduled Off-Site Backups:** Register additional literary content types (e.g., *Fragments*, *Short Stories*, *Letters*) declaratively via the `cms_502_extra_entities` filter in `class-cpt-poems.php`, and schedule automated off-site archiving of `npm run wp:backup` snapshots.

---

## 3. Pillar 2 — FrontEnd (`src/`, `public/`, `scripts/`, Netlify Edge)

### 3.1 Completed Baseline (Chunks 3–6 & Transfer Chunks A–D)

- [x] **Astro 5 + Netlify Hybrid Architecture:** Configured `astro.config.mjs` (`astro ^5.5.0`, `@astrojs/netlify ^6.2.0`, `@astrojs/rss`, `@astrojs/sitemap`) and schema-validated `netlify.toml` (`publish = "dist"`, `command = "npm run build"`, `NODE_VERSION = "22"`, `node_bundler = "esbuild"`, `[template] incoming-hooks = ["WordPress"]`, immutable `/_wp-media/*` CDN cache headers).
- [x] **Typed Data Layer & Media Mirror (`src/lib/wp/`):** Built Zod-validated `WPGraphQL` client (`src/lib/wp/client.ts`) with automatic offline **Seed Studio** fallback (`src/lib/wp/seed.ts`, `WP_FORCE_SEED`) and deterministic build-time SHA-256 mirror (`src/lib/wp/media-mirror.ts`) caching WordPress images and Poem `.mp3`/`.m4a` audio into `public/_wp-media/`.
- [x] **Core Routes, Search, SEO & Forms:** Delivered `/`, `/about`, `/posts`, `/posts/[slug]`, `/poems`, `/poems/[slug]`, `/categories`, `/categories/[slug]`, `/rss.xml`, `/robots.txt` (`src/pages/robots.txt.ts`), `/api/search-index.json`, `/thank-you`, `/404`, and SSR `/preview` (`src/pages/preview.astro`, `prerender = false`). Retired Pagefind in favor of lazy-loaded `/api/search-index.json` with deterministic Greek diacritic and final-sigma folding (`src/lib/search-fold.ts`), plus SSR-safe **Netlify Forms** (`public/__forms.html` + `NewsletterDispatchForm.astro`).
- [x] **Developer & Transfer Tooling (`scripts/`):** Built `start-local.ps1` (`npm run local`, auto-provisioning `.env` / `wordpress/.env`), `preview-dist.mjs` (`npm run preview` & `verify:local`), `verify-netlify-ready.mjs` (`npm run verify:netlify`), and `npm run verify`.

### 3.2 Needed for `v1.0` Launch

| ID | Task | Priority | Dependencies | Target Files / Systems | Definition of Done |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FE-01** | Implement Bespoke **Home** (`src/pages/index.astro`) per `DS-01` | **P0** | `DS-01`, `FE-03` | `src/pages/index.astro`, `src/components/ArchiveEntryCard.astro`, `src/components/NewsletterDispatchForm.astro` | Starter slot layout upgraded to `DS-01` visual choreography while preserving all `data-home-slot` contracts (`heroHeadline`, `heroSubheadline`, `whatThisIs`, `howItStarted`, `extraContent`, `curatedEntries`, `NewsletterDispatchForm`), `WebSite` JSON-LD, and zero-FOUC Light/Dark theme parity. |
| **FE-02** | Implement Bespoke **About** (`src/pages/about.astro`) per `DS-02` | **P0** | `DS-02`, `FE-03` | `src/pages/about.astro`, `src/layouts/BaseLayout.astro`, `src/components/NewsletterDispatchForm.astro` | Starter layout upgraded to `DS-02` composition while preserving `data-about-slot` bindings (`title`, `leadStatement`, `featuredImageUrl`/`featuredImageAlt`, `content`, `colophonNote`, `NewsletterDispatchForm`), and graceful degradation when `featuredImageUrl` is omitted. |
| **FE-03** | Extract `< 4 KB` `currentColor` Astro `<Symbol />` Components | **P0** | `DS-03` | `src/components/symbols/` (e.g., `SymbolMark.astro`), `src/pages/index.astro`, `src/pages/about.astro` | Clean single-motif SVG vectors from `DS-03` packaged as typed Astro components under `src/components/symbols/`, each strictly `< 4 KB`, using `fill="currentColor"` with tight `viewBox` bounds and `aria-hidden="true"` (or accessible `title`), rendering crisply against `--ink-primary` / `--accent-primary` in both Light Paper and Dark Evening modes. |
| **FE-04** | Historical Netlify Free deployment (superseded by the Cloudflare Workers migration) | **Completed / superseded** | `BE-02` | `netlify.toml` (legacy redirect stub) | The prior `olon-502` Netlify project and Forms setup are historical; production hosting and build dispatch now use Cloudflare Workers and GitHub Actions. |
| **FE-05** | Self-Hosted WOFF2 Font Preloading & Default OpenGraph Image | **P1** | `DS-04` | `public/fonts/`, `public/og-default.png`, `src/layouts/BaseLayout.astro`, `src/styles/tokens.css` | Editorial serif/sans WOFF2 font subset files committed in `public/fonts/`, preloaded cleanly in `BaseLayout.astro` with `@font-face` (`font-display: swap`) mapped to `--font-serif` / `--font-sans` in `tokens.css`; `public/og-default.png` wired as fallback `og:image` / `twitter:image` when entries lack a `featuredImageUrl`. |

### 3.3 Post-`v1.0` Backlog

* **`FE-06` — Custom Domain, SSL & Build-Time Per-Entry OG Cards:** Attach the production custom domain and DNS in Netlify with automatic Let’s Encrypt SSL, and add build-time generation of minimalist typographic OpenGraph share cards for individual Poems and Posts.

---

## 4. Pillar 3 — Design (UX Architecture, Visual Art-Direction & Brand Symbols)

### 4.1 Completed Baseline (Chunk 4 & Draft Symbol Prep)

- [x] **Figma-Mapped Token System (`src/styles/tokens.css` & `global.css`):** Implemented Light Paper (`#faf8f5` `--surface-paper`, `#1c1b19` `--ink-primary`, `#9e5338` `--accent-primary`) and Dark Evening (`[data-theme="dark"]`: `#141312`, `#ede9e1`, `#d6896c`) palettes switched before first paint in `BaseLayout.astro`.
- [x] **Semantic Category Accent Tokens:** Defined 5 synced Category palettes (`neutral`, `terracotta`, `sage`, `slate`, `ink`) via `[data-accent="*"]` across both themes.
- [x] **Literary Reading Measures:** Differentiated prose (`--measure-prose: 64ch` via `.reading-column`) from verse (`--measure-verse: 54ch` via `.verse-column` and `.verse-canvas` with `white-space: pre-wrap`, `line-height: 1.95`).
- [x] **Raw Brand Symbol Draft Sheets (`symbols-images-draft/`):** Prepared two vectorized emblem sheets via `visioncortex VTracer 1.0.0` (`2752 x 1536` artboards, `fill="#000000"`): `symbols-batch.svg` (~129 KB) and `Symbols-batch-2.svg` (~337 KB).

### 4.2 Needed for `v1.0` Launch

| ID | Task | Priority | Dependencies | Target Files / Systems | Definition of Done |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DS-01** | **Home Landing Page** Visual Art-Direction | **P0** | None | Figma / `src/pages/index.astro` design spec | Approved desktop + mobile visual specification for **Home** (*Hero*, *What This Is*, *How It Started*, optional *Extra Blocks*, *Selected Reading*, and *Quiet Dispatch* subscribe module), defining editorial grid/split-column pacing, typographic scale, hairline dividers, and exact symbol placements. |
| **DS-02** | **About Page** Editorial Layout & Colophon Composition | **P0** | `DS-01` | Figma / `src/pages/about.astro` design spec | Approved **About** composition covering `title`, `leadStatement`, archival `featuredImage` framing, essay body rhythm, `colophonNote` treatment, and `NewsletterDispatchForm` correspondence block with visual parity to Home. |
| **DS-03** | **SVG Brand Symbol Curation & SVGO Optimization** | **P0** | None | `symbols-images-draft/symbols-batch.svg`, `symbols-images-draft/Symbols-batch-2.svg` | Selected emblem motifs isolated from the ~129 KB and ~337 KB `2752 x 1536` `VTracer` sheets into individual tight-cropped `viewBox` SVG masters, simplified via SVGO to `< 4 KB` per symbol, and normalized to `fill="currentColor"` (zero hardcoded `#000000` fills). |
| **DS-04** | **Typography, Contrast & Default OG Card Sign-Off** | **P1** | `DS-01`, `DS-02` | `src/styles/tokens.css`, `src/styles/global.css`, `public/og-default.png` | Final editorial serif/sans WOFF2 font pairing signed off; Light Paper and Dark Evening contrast ratios verified across all tokens; `320px–414px` mobile poetry wrapping/hanging-indent behavior specified so long verse lines wrap cleanly without horizontal scroll; `1200 x 630` `public/og-default.png` artwork delivered. |

### 4.3 Post-`v1.0` Backlog

* **`DS-05` — Netlify Branch Split-Testing UX Experiments:** Design alternative Home hero or reading-list layout variants on a secondary Git branch to evaluate reader engagement using Netlify’s zero-code Split Testing traffic slider.

---

## 5. Pillar 4 — QA (Integration, Accessibility, Performance & Launch Readiness)

### 5.1 Completed Baseline (Chunks 2, 6 & Local/Netlify Chunks A–D)

- [x] **Production Build & Netlify Pre-Flight Gate (`npm run verify`):** Pipeline executes `astro build` → `verify:netlify` (`scripts/verify-netlify-ready.mjs`) → `verify:local` (`scripts/preview-dist.mjs --smoke-test`, 31 live HTTP routes), followed by `npm run verify:seo` (26 checks) and `node ./scripts/run-qa-audit.mjs` (96 built HTML pages, 23 content, i18n, search, asset, and documentation checks).
- [x] **Local Launcher & Fallback Verification (`npm run local`):** PowerShell 5.1 `scripts/start-local.ps1` verified for automatic `.env` / `wordpress/.env` provisioning, Docker detection, and seamless **Seed Studio** startup when Docker is stopped.
- [x] **Backend GraphQL & Lint Suite (`npm run wp:verify`):** Implemented `wordpress/scripts/verify-graphql.ps1` covering `php -l` syntax checks and 10 live `/graphql` queries plus preview secret rejection tests.

### 5.2 Needed for `v1.0` Launch

| ID | Task | Priority | Dependencies | Target Files / Systems | Definition of Done |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **QA-01** | Live WP ↔ Astro Build & Image/Audio Media-Mirror Verification | **P0** | `BE-04`, `FE-04` | `src/lib/wp/client.ts`, `src/lib/wp/media-mirror.ts`, `public/_wp-media/`, Netlify Build logs | Production Netlify build pulls live WordPress entities (confirming zero Seed Studio fallback leakage); every featured image, inline image, and Poem `.mp3`/`.m4a` file resolves from `/_wp-media/<sha256>-<name>.<ext>` with `200 OK` and `immutable` cache headers and zero references to the WordPress origin hostname in rendered HTML. |
| **QA-02** | Live WordPress → `/preview` & *Publish* → Netlify CDN Loop Verification | **P0** | `BE-03`, `FE-04` | `src/pages/preview.astro`, `wordpress/plugins/cms-502-core/`, `wordpress/themes/cms-502-headless/index.php` | Valid `/preview?id=<id>&token=<secret>` renders unpublished drafts and `wp_get_post_autosave()` edits with `Cache-Control: private, no-store, no-cache, must-revalidate` and `X-Robots-Tag: noindex, nofollow`; invalid/missing token returns `403`; clicking *Publish* or **⚡ Publish to Netlify** triggers PHP `shutdown` hook (`HTTP 200`) and updates live Netlify CDN in ~30–60s; logged-out visit to WP root redirects cleanly to Netlify. |
| **QA-03** | Form-Free Direct Contact Invariants (`npm run test:contact`) | **DONE (PR #9)** | `src/components/DirectContactBlock.astro`, `scripts/verify-contact-security.mjs` | **RETIRED:** Netlify Forms `quiet-dispatch` & `/thank-you` permanently removed. **REPLACED BY:** `DirectContactBlock.astro` (`mailto:fotispastrakis@gmail.com` + copy button + `aria-live="polite"`) verified by `npm run test:contact` and CSP `form-action 'none'`. |
| **QA-04** | WCAG 2.2 AA Accessibility & Mobile (`320px–414px`) Verse Fidelity Audit | **P0** | `FE-01`, `FE-02`, `FE-03`, `FE-05` | All routes (`/`..`/404`), `src/styles/tokens.css`, `src/components/ArchiveSearchModal.astro`, `scripts/preview-dist.mjs` | Zero WCAG 2.2 AA contrast failures across Light Paper, Dark Evening, and all 5 `[data-accent="*"]` pills; full keyboard navigation (`Tab`, focus rings, `Cmd/Ctrl + K` ArchiveSearchModal focus trap/Escape, audio player controls); Poem `.verse-column` (`54ch`) & `.verse-canvas` (`white-space: pre-wrap`) preserve stanza breaks and leading indents without horizontal overflow across `320px–414px`; `npm run verify` passes 100% post-Chunk 7A edits. |
| **QA-05** | Lighthouse ≥ 98 Core Web Vitals & Staging `robots.txt` Audit | **P1** | `FE-01`, `FE-02`, `FE-05`, `QA-01` | Production & Deploy Preview URLs, `src/pages/robots.txt.ts`, `sitemap-index.xml`, `/rss.xml` | Lighthouse mobile/desktop scores ≥ 98 across Performance, Accessibility, Best Practices, and SEO on `/`, `/about`, `/posts/[slug]`, and `/poems/[slug]`; Netlify Deploy Preview URL serves `Disallow: /` from `/robots.txt`; Production `/robots.txt` advertises `Allow: /` and `Sitemap:` pointing to valid `sitemap-index.xml`; `/rss.xml` validates cleanly. |

### 5.3 Post-`v1.0` Backlog

* **`QA-06` — Backup & Disaster-Recovery Restore Drill:** Execute a timed end-to-end recovery rehearsal using `npm run wp:backup` and `wordpress/scripts/restore-content.ps1 -NewSiteUrl` between local Docker and cloud WordPress, verifying zero content, meta, or media loss.
* **`QA-07` — Hosted Frontend CI Failure Triage *(RETIRED — PR #11)*:** `.github/workflows/frontend-qa.yml`, `.github/workflows/frontend-qa-triage.yml`, and `npm run test:triage` were deleted in PRs #11–#12. All CI verification now runs inside the single `@v7` workflow `.github/workflows/cloudflare-deploy.yml`.

---

## 6. Milestone Execution Sequence (`M1` → `M4`) & PM Risk Register

### 6.1 Milestone Execution Sequence

| Milestone | Gate Name | Included Work Items | Exit Gate Criteria |
| :--- | :--- | :--- | :--- |
| **`M1`** | **Backend Verification & Design Art-Direction** | `BE-01`, `DS-01`, `DS-02`, `DS-03` | `npm run wp:verify` passes on local Docker; Figma layouts for Home & About and SVGO-optimized `< 4 KB` symbol masters are signed off. |
| **`M2`** | **Frontend Craft, Typography & Cloud Provisioning** | `DS-04`, `FE-03`, `FE-01`, `FE-02`, `FE-05`, `BE-02`, `FE-04` | Bespoke Home/About, `<Symbol />` components, WOFF2 fonts, and `og-default.png` pass local `npm run verify`; cloud WordPress (`WPGraphQL` + `.zip`s) and Netlify Free site (env vars + Forms detection) are live. |
| **`M3`** | **Integration, Launch Content & Webhook Wiring** | `BE-03`, `BE-04`, `QA-01`, `QA-02`, `QA-03` | WordPress ↔ Netlify webhooks and `CMS_502_PREVIEW_SECRET` are wired; real launch content is authored and backed up; live media mirroring, `/preview`, auto-publish, and `quiet-dispatch` forms pass QA. |
| **`M4`** | **Final Quality Gate & `v1.0` Public Launch** | `QA-04`, `QA-05` | WCAG 2.2 AA, `320px–414px` mobile verse fidelity, Lighthouse ≥ 98, staging/prod `robots.txt`, and final `npm run verify` pass with zero P0/P1 defects; `v1.0` declared live. |

### 6.2 PM Risk Register

| Risk | Likelihood | Impact | Mitigation & Owner |
| :--- | :--- | :--- | :--- |
| **Silent Seed Studio Fallback in Production (`WP_GRAPHQL_URL` unreachable from Netlify build container)** | Medium | High | **BackEnd + QA (`BE-02`, `QA-01`):** Verify WordPress `/graphql` is publicly reachable over HTTPS (never `localhost:8080`) and inspect live build pages/logs during `QA-01` to confirm real WP posts/poems replace Seed Studio fixtures. |
| **`/preview` Returns `401`/`403` Due to Secret Mismatch or Netlify Secrets Controller Scope** | Medium | High | **FrontEnd + BackEnd (`FE-04`, `BE-03`, `QA-02`):** Ensure `CMS_502_PREVIEW_SECRET` is scoped strictly to **Builds + Functions** (excluding *Post processing* when marked secret) and matches **Settings → Jamstack 502** verbatim. |
| **Netlify Forms (`quiet-dispatch`) Silently Drops Submissions** | Medium | Medium | **FrontEnd + QA (`FE-04`, `QA-03`):** Enable **Forms → Enable form detection** in Netlify UI *before* triggering a fresh deploy so Netlify parses `dist/__forms.html`, and verify with a live test submission in `QA-03`. |
| **Linux PHP Host Rejects Windows-Zipped Plugin/Theme Archives** | Low | Medium | **BackEnd (`BE-02`):** Never use Windows `Compress-Archive`; always generate `cms-502-core.zip` and `cms-502-headless.zip` via `npm run wp:package` (`package-zips.ps1` using `.NET ZipArchive` POSIX forward slashes). |
| **Raw `VTracer` SVGs (`129–337 KB`) Inflate HTML Payload & Break Dark Mode** | High *(if skipped)* | Medium | **Design + FrontEnd (`DS-03`, `FE-03`):** Enforce `< 4 KB` SVGO budget per extracted `<Symbol />` component and replace all hardcoded `fill="#000000"` with `fill="currentColor"`. |
| **Long Poem Lines Overflow or Clip on `320px–414px` Viewports** | Medium | Medium | **Design + QA (`DS-04`, `QA-04`):** Validate `.verse-column` (`54ch`) and `.verse-canvas` (`white-space: pre-wrap`) line-wrapping across `320px–414px` viewports during `DS-04` and `QA-04`. |

---

## 7. Pre-Launch Hosting Decision Gate — GitHub Pages vs. Netlify / Cloudflare Pages (Custom Domain)

**Decision Timing:** Deferred to **Pre-Launch Sign-Off** (when the user declares the project ready for pre-launch). Both paths support a custom domain with free HTTPS at **\$0.00/mo**, with a clear architectural trade-off on serverless capabilities.

### 7.1 What Works Out-of-the-Box on GitHub Pages + Custom Domain (\$0/mo)
- All pre-rendered static HTML pages (`/`, `/about`, `/poems`, `/publications`, `/other-arts`, `/other-arts/photography`, `/search`, etc.).
- Self-hosted `GFS Neohellenic` WOFF2 font subsets, Light/Dark palettes, static `EL/EN` i18n, Figma menu bar + `#BREAD`, Orbital Menu, Double Diamond `/about`, and lazy-loaded unified `/api/search-index.json` search.
- Custom domain (`public/CNAME` + DNS `A`/`CNAME` records) with free Let's Encrypt HTTPS and GitHub Actions CI/CD on every `git push`.

### 7.2 What Stops Working on Pure GitHub Pages (Static-Only Constraints)
1. **Serverless Contact Functions (`netlify/functions/csrf.mts`, `contact.mts`, `submission-created.mts`):** GitHub Pages does not execute backend functions.
2. **Live Request-Time 500px Signed URL Refresh (`src/pages/api/photos-500px.ts`):** Cannot refresh expiring CDN signatures dynamically at request time without a server/worker or scheduled rebuild.
3. **On-Demand SSR WordPress Draft Previews (`/preview`):** Requires an on-demand SSR compute function.
4. **Custom HTTP Response Security Headers (`netlify.toml`):** GitHub Pages does not support custom `Strict-Transport-Security`, `X-Frame-Options`, or immutable cache rules.

### 7.3 Two-Option Pre-Launch Decision Matrix

| Criteria | Option A — Pure GitHub Pages + Custom Domain (\$0/mo) | Option B — Netlify (or Cloudflare Pages) Free Tier + Custom Domain (\$0/mo) |
| :--- | :--- | :--- |
| **Source & Auto-Deploy** | GitHub repo + `.github/workflows/deploy.yml` on push | GitHub repo + automatic deploy on push |
| **Custom Domain & SSL** | `public/CNAME` + DNS `A`/`CNAME` records (Free Let's Encrypt SSL) | Built-in custom domain DNS + Free Let's Encrypt SSL |
| **Astro Adapter (`astro.config.mjs`)** | Remove `@astrojs/netlify`; switch strictly to `output: 'static'` | Keep `@astrojs/netlify` hybrid SSG + serverless functions |
| **500px Photography Freshness** | Add a scheduled daily GitHub Action running `node ./scripts/sync-500px-sipno.mjs` + rebuild so signed CDN URLs stay fresh | Built-in snapshot + live `/api/photos-500px` proxy |
| **Contact Form Email Delivery** | Point forms to FormSubmit / Formspree / Web3Forms or a free Cloudflare Worker | Full hardened stack (`csrf.mts`, `contact.mts`, `submission-created.mts`, Turnstile, rate limit, Brevo/Resend) works natively |
| **WordPress Draft Previews (`/preview`)** | Not available on static GitHub Pages | Works out of the box via `.netlify/v1/functions/ssr` |
| **HTTP Security & Cache Headers** | GitHub Pages platform defaults only | Full custom headers from `netlify.toml` (`HSTS`, `X-Frame-Options`, `Content-Security-Policy-Report-Only`, immutable `/_astro/*`) |
| **Refactoring Required at Pre-Launch** | Medium (remove Netlify adapter/SSR `/preview`, add GH Action + external form endpoint) | Zero refactoring; connect custom domain and verify env vars |

---

## 8. Zero-Cost (`$0.00/mo`) Backend Policy Roadmap *(Planned — Backend Pending)*

> **Implemented Frontend Foundations:** EU GDPR Cookie Consent (`GdprCookieNotice.astro` + `cookie-consent.ts`), Turnstile prior-consent gating & `6s` watchdog, Adverse-Action Fallback UI (`C-C5`/`C-C7`), client `3s` dwell timer (`C-C2`), 500px archival SVG fallback (`B-B3`), and shadow `Content-Security-Policy-Report-Only` + `Permissions-Policy` headers (`A-A3`).

To guarantee a hard **`$0.00/month`** ceiling on the backend with zero overage risk:
1. **Local-Only Docker WordPress → Git Snapshot:** Run WordPress authoring strictly on `localhost` (`$0`), commit synced content/media to Git, and gate SSR `/preview` behind `DISABLE_SSR_PREVIEW` in production.
2. **Netlify Quota & Build Budget Shields:** Enforce `build.ignore` in `netlify.toml` for doc-only commits (`300 min/mo` cap), run pre-deploy security/QA gates on free GitHub Actions public-repo runners (`$0`), and enforce early `Content-Length <= 8192` guards in `contact.mts`.
3. **Edge-Cached `photos-500px.ts`:** Add Cloudflare-compatible cache headers plus snapshot `200` fallback (`X-Data-Source: snapshot-fallback`) and weekly GitHub Actions snapshot sync.
4. **Eliminate Netlify Forms `100/mo` Cap:** Route `NewsletterDispatchForm` primarily through `/.netlify/functions/contact` (keeping `/__forms.html` only for non-JS fallback) and add HTTP `429` quota failover from Resend/Brevo to the `$0` FormSubmit relay in `_shared/mail.mts`.


---

## 9. Upcoming Product Work & Open Items

| Item | Status | Notes |
| :--- | :--- | :--- |
| Two more SoundCloud embeds in `/other-arts#music` | Planned | Append two objects to `MUSIC_EMBEDS` in `src/data/music-embeds.ts`; no template or CSS work. Needs the player URLs and attribution links. |
| Google Drive content intake and publication boundary | Guard implemented; workflow improvements remain | Human-started exports keep Drive as the source; importer emits only `published` entries, and published content reaches the site through a reviewed pull request. Stable entry IDs, TXT/Markdown alignment, batch auditing, atomic/recoverable staging, Drive revision preconditions, catalog enrichment and legacy-draft remediation remain open. No live Drive revision behavior or write access was verified. |
| Promote `Content-Security-Policy-Report-Only` to enforcing | Planned (pre-launch) | Watch production reports first; the policy is in `public/_headers` and `src/middleware.ts` (`form-action 'none'`, see [SECURITY_GDPR.md](./SECURITY_GDPR.md)). |
| Cloudflare & GitHub cutover credentials | Needs live account access | Only `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` in GitHub Secrets (plus optional `WP_GRAPHQL_URL` / `CMS_502_PREVIEW_SECRET` for live WordPress). Zero form/mail/Turnstile/CSRF/KV credentials needed. |
| Figma sync of the 75/25 button material | Open | The Figma frame defines geometry only; see [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md). |
| Wave 2 WLON Drive publication (`o-syllogikos-mas-karkinos`) & catalog reconcile | Merged (PR #14, `d422d24`) | Promoted to `published` in `Poetry & Creative Writing` → `Wlon-Content — Ingestion-Ready` and live on `olon502.com`. |
| Wave 3 `OBS-01` (Mobile About) & `OBS-02` (3-Tile Orbital Triptych) | Active in PR #15 (`feat/obs-01-obs-02`) | Revised `<olon-about-orbit>` (Sticky Q1 + 5-line clamp/`Περισσότερα` disclosure) and `<olon-category-gateway>` (3 arch tiles replacing `id="work"` with `--p` counter-directional scroll kinematics); awaiting mobile/desktop QA and merge. |
| Remaining optional backend items (hosted WordPress, scheduled off-site backups) | Optional | Tracked under `BE-02`–`BE-05`; `CMS_502_Jamstack_Sync` bug fixed in PR #12. |

## 10. Documentation Governance

Project documentation is limited to `README.md` (minimal public overview) plus nine files in `docs/`: `ATOMIC_CATALOG.md`, `BACKEND_ARCHITECTURE.md`, `CONTACT_FORM_SETUP.md`, `DESIGN_SYSTEM.md`, `FEATURE_MAP.md`, `FRONTEND_ARCHITECTURE.md`, `PROJECT_ROADMAP.md`, `QA_TESTING.md`, `SECURITY_GDPR.md`. `AGENTS.md` is the single root-level operational guide for coding agents and is not part of the public documentation canon; compatible agents such as Google Antigravity load it as workspace instructions. New public-documentation facts go into the best-matching canonical file instead of new `.md` files. The rule lives in `.agent/rules/docs-steward.md`; `wordpress/README.md` (bundle quickstart) is intentionally kept beside the WordPress code and is outside this canon.

---

## 11. Technical Migration Audit Cross-Check (`2026-12-29`)

Cross-checked against the Google Doc **`ΩΛΟΝ 502 Technical Migration Audit`** (`1of3SxPlAp_6SIOGmMppXAutcwwEmnFgQB6EvhjsyaoA`) and the current repository state (`main` + local `PairedDepthBand` and `/posts` retirement changes).

### 11.1 Five Governing Migration Decisions

| # | Decision | Status | Verified Repo Note |
| :--- | :--- | :--- | :--- |
| **1** | Dedicated apex domain **`olon502.com`** over `olon.fotisp.gr` | **Adopted (PR #9)** | Canonical origin locked to `https://olon502.com` in `astro.config.mjs`, `public/_headers`, `public/.well-known/tdmrep.json`, `src/middleware.ts`, and `cloudflare-deploy.yml`. |
| **2** | Stay on **Astro 5.x** through DNS cutover; defer **Astro 6.4.x / 7.x** to Phase 2 | **Adopted** | Avoids compounding Node `22.12+`, Zod 4 (`astro/zod`), Content Layer, and Rust-compiler changes with domain cutover. |
| **3** | Retire **Pagefind** in favor of lazy-loaded `/api/search-index.json` with deterministic Greek folding | **DONE (`2026-12-28`, `284f609`)** | `pagefind` uninstalled, `dist/pagefind/` removed, `'wasm-unsafe-eval'` dropped from CSP, `src/lib/search-fold.ts` (`8/8` tests) added. Measured at **78 items**: `120.1 KB` raw / `31.0 KB` gzip / `25.3 KB` brotli. |
| **4** | **Umami Cloud Hobby (EU region, `$0/mo`)** for 7 custom Membrane KPI events | **Deferred / Open** | Disclose in `/privacy` before enabling; zero analytics currently active. |
| **5** | **Cloudflare Workers Free (`ASSETS`-only)** instead of Netlify 300-credit plan | **DONE (PR #9)** | Migrated to `@astrojs/cloudflare` + `wrangler.jsonc` (`ASSETS`-only, `workers_dev: false`, `preview_urls: true`, `244.75 KiB` gzipped Worker). Legacy `netlify.toml` reduced to no-op `301` redirect stub. |

### 11.2 Audit Findings — Already Closed vs. Open

**Already closed in repo (removed from Phase 0A backlog):**
- [x] **Privacy, Cookies & Consent Parity (`PR #7`, `4966142`):** `/privacy`, `/cookies`, `cms502-theme` parity, `500px` pre-consent gating, `__Host-olon_csrf` / `olon_csrf`, and inline Art. 13 form notices.
- [x] **SEO Option A Core (`PR #8`, `f9633f8`):** Greek `<head>` parity, `/en` & `/en/about` landings, partial reciprocal `hreflang`, dual-DOM `[data-lang-en lang="en" data-nosnippet]` quarantine (`861` tags), `/contact` and 55 `@Sipno` details excluded from `sitemap-0.xml` (`32` URLs), `verify:seo` CI gate (`27/27` passing).
- [x] **Pagefind Retirement (`284f609`):** Lazy `/api/search-index.json`, `src/lib/search-fold.ts`, zero `data-pagefind*`, zero `'wasm-unsafe-eval'`.
- [x] **Paired Depth Footer Band *(local working tree)*:** `src/components/PairedDepthBand.astro` added to photography (`index.astro`, `[slug].astro`) and music (`[slug].astro`) templates linking to `Ετερόφωτοι ήλιοι`, `Προϊ-ον`, `Νέο κοστούμι`, and `/about`.
- [x] **`/posts` Consolidation *(local working tree)*:** `src/pages/posts/` deleted; permanent `301` rules added in `netlify.toml` (`/posts` → `/publications`, `/posts/:slug` → `/publications/:slug`, `/posts/gama-to-amvourgo-kai-erotepsou` → `/publications/gama-to-amvourgo-kai-erotefsou`); `dist/posts/` absent verified by `verify:netlify`, `verify:local`, and `verify:seo` (`93` HTML pages, `16` JSON-LD blocks).

**Still open (ordered by audit phase):**
- **Phase 0A (Pre-Cutover Hygiene):**
  - [x] Locked `build: { format: 'file' }` with `trailingSlash: 'never'` in `astro.config.mjs` and `.html`-stripped canonicals/`hreflang`/`og:url` in `BaseLayout.astro` *(verified by `verify-seo.mjs` zero `.html` leaks)*; **remaining remote UI step:** disable Netlify **Pretty URLs** in **Project configuration → Developer settings → Post processing → Pretty URLs**.
  - [ ] Add `status === 'published'` guard in `src/data/about-double-diamond.ts` and sync upgraded Phases III–IV About narrative.
  - [ ] Verify Greek `<language>el</language>` and Greek feed metadata in `src/pages/rss.xml.ts`.
  - [x] **WP-Only Poem Visibility & `SEED_HOME_COPY` `{ el, en }` Split *(local working tree)*:** `src/pages/poems/[slug].astro` tags WP-only poems with accurate source `lang` (`el`/`en`) outside `[data-lang-en]` and adds a quarantined `English translation forthcoming` notice when Greek-only; `src/lib/wp/seed.ts` exports explicit `SEED_HOME_COPY` `{ el, en }` driving both `SEED_HOME_PAGE` and `SEED_HOME_EN`.
- **Phase 0B (OG Cards, WCAG 2.2 AA, TDM, Press, Analytics & Cost Shields):**
  - [x] **4-Layer EU/Greek TDM Opt-Out Stack & `/terms` *(local working tree)*:** Shipped bilingual `/terms` (citing EU DSM Art. 4(3), Greek Law 2121/1993 Art. 21B / Art. 9 Law 4996/2022, EU AI Act Art. 53(1)(c)), `robots.txt` AI crawler rules + lowercase AIPREF `Content-Usage`, `public/.well-known/tdmrep.json` (bare JSON array, integer `1`), `TDM-Reservation`/`TDM-Policy` headers in `netlify.toml`, and `<meta name="tdm-reservation">` in `BaseLayout.astro`.
  - [x] Ship `/press` and `/en/press` *(local working tree)*: dedicated single-locale press & curatorial kit (`src/data/press-kit.ts`, `src/components/views/PressPageView.astro`, `src/pages/press.astro`, `src/pages/en/press.astro`) with reciprocal `hreflang`, Master Existence Statement, exact 100-word bilingual bio, Poetry Expo 27 / Pause Art Mag credits, monochrome stills & downloadable PNG/SVG assets, verbatim sample poems, SoundCloud links + consent-gated `MusicEmbedStack` (`locale`-aware), OG PNG cards (`/og/press.png`, `/og/en/press.png`), and explicit exclusion from `/api/search-index.json`.
  - [x] **Build-time `1200×630` monochrome OG cards *(local working tree)*:** `src/pages/og/[...slug].png.ts`, `src/lib/og-cards.ts`, and `src/lib/og-render.ts` (`satori` + `@resvg/resvg-js`, 6 static `GFS Neohellenic` `.woff` subsets in `src/assets/og-fonts/`, `loadSystemFonts: false`, NFC normalization, SHA-256 disk cache). Emits `30` verified `1200×630` PNGs (`1706.1 KB` total, max `63.9 KB`); visually inspected Greek diacritics on `proi-on.png`, `eterofotoi-ilioi.png`, `gama-to-amvourgo-kai-erotefsou.png`, and `en.png`.
  - [x] **WCAG 2.2 AA polish *(local working tree)*:** poetry `<span class="verse-line">` hanging indents, dual-ring `:focus-visible` + `scroll-padding-block-end` (`C43`), `44×44px` orbital menu targets collapsing cleanly below `480px`, `OrbitalCanvasBackdrop` `prefers-reduced-motion`/visibility static frame gating, Safari `<dialog>` explicit `triggerEl` focus return (`OrbitalMenuModal`, `photo-inspector-dialog`, `gdpr-preferences-dialog`), and explicit Turnstile `astro:before-swap` teardown / `astro:page-load` remount. *(Automated Playwright + `@axe-core/playwright` remains in the 12-point browser QA handoff.)*
  - [ ] Wire **Umami Cloud Hobby (EU)** (7 events, disclosed in `/privacy`), offload audio to Cloudflare R2 (`media.olon502.gr`), add `build.ignore` in `netlify.toml`, and consider extending `/api/search-index.json` `Cache-Control` to `public, max-age=3600, stale-while-revalidate=86400` if desired.
- **Phase 1 (Domain Cutover on `olon502.com`):**
  - [ ] Confirm `olon502.com` SSL/TLS is **Full (strict)** + DNSSEC + optional 1 Cloudflare Free WAF rule on `/api/*` and `/preview`.
  - [ ] Pause `wlon.netlify.app` auto-publishing once legacy `301` redirect to `https://olon502.com/:splat` is verified live, then optionally remove `netlify.toml`.
  - [ ] Run post-cutover `curl -sI` suite, verify GSC Domain + URL-Prefix properties, submit Change of Address (`180-day` window) and `sitemap-index.xml`.
- **Phase 2 (Automation & Upgrade Gate — Weeks 6+):**
  - [ ] Keyless GitHub Actions `ingest-wlon-content.yml` (GCP WIF OIDC) + 5 CI gates + `slug-lock.json`.
  - [ ] Evaluate **Astro 5 → 6.4.x** (Node `22.12+`, Zod 4 `astro/zod`, Content Layer API, Built-in Fonts API, native CSP with `@astrojs/netlify@7+ staticHeaders: true`) and keep standby `wrangler.jsonc` for Cloudflare Workers Static Assets.
- **Local Browser QA Handoff (12 checks from audit §5):** Computed monochrome contrast sweep (`SC 1.4.11`), orbital targets at `360×800`/`390×844` (`SC 2.5.8`), Greek `#gdpr-cookie-bar` `≤5%` budget, Safari mouse-click `<dialog>` focus return, `ClientRouter` soft-nav/audio/Turnstile state, zero pre-consent third-party network calls, storage key parity, VoiceOver/NVDA pronunciation, OG PNG Greek diacritic inspection, hanging-indent & 200% zoom reflow, live CSP + R2 `206` Range check, and sticky chrome focus obscuration (`SC 2.4.11`).
