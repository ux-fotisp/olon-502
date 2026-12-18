# ΩΛΟΝ 502 (`wp-jamstack-cms-502`)

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/ux-fotisp/olon-502)

A minimalist, near-zero-cost **Astro 5 + Netlify Jamstack** literary & visual archive with an optional **Headless WordPress (`WPGraphQL`)** studio—featuring a **Figma `Main-Page-Rev-1` monochrome glassmorphism UI**, **Orbital Navigation**, **bilingual `EL / EN` static i18n**, **Landscape Double Diamond `/about`**, **500px Photography Gallery (`@Sipno`)**, and a **hardened zero-cost serverless Contact Form**.

---

## Key Features

- **Figma-Aligned Sticky Menu Bar & `#BREAD` Navigation:** Matches Figma **`olon-502` / `Main-Page-Rev-1` (`104:1451`)** 1:1 on the Home page (left `38×38` dotted orbital `Φ` mark, centered icon-only Search & Contact frosted pills, right `Group 55` glyph + `ΜΕΝΟΥ` pill), adds **`#BREAD`** (Back button + bilingual breadcrumbs) on all subpages, and auto-hides on scroll-down past `> 150vh`.
- **Symmetric 5-Node Orbital Menu Overlay:** Native `<dialog>` overlay (`Cmd/Ctrl + K`) with 5 pentagon-spaced orbital entities (`Home`, `Poems`, `Publications`, `Other Arts`, `About Me`), icon-only Search & Contact circles below `Φ`, compact top-right overlapping `✕` orb, and paired **`EL | EN`** + **`Light | Dark`** controls.
- **4-Stage Above-the-Fold Orbital Hero:** Staggered entry timeline (circles → 36 rotating external particles → 40 symbols → hero typography & CTAs) with full `prefers-reduced-motion: reduce` support.
- **Strict `1.200` Minor-Third Typography (`18px` base):** Self-hosted **`GFS Neohellenic`** (`400`, `400i`, `700`, `700i`) for Greek and Latin across Light (`#E8E7E2`) and Dark (`#141414`) monochrome palettes.
- **3-Size Frosted Pill System & Generous Negative Space:** Reusable `PillButton.astro` and global `.btn--sm` / `.btn--md` / `.btn--lg` styles inherit the Menu Bar frosted pill proportions across every page, paired with expanded negative space below `#hero`.
- **Landscape Double Diamond (`/about`):** Interactive 4-phase SVG journey (*Origins, Method, Friction, Synthesis*) synchronized with a frosted glass reading track and keyboard navigation.
- **Bilingual Poetry, Publications & 3-Craft `/other-arts` Showcase:** Verbatim `EL`/`EN` poetry archive (including 7 translated works), cleaned publications catalog (no `ISBN`/`σελ.`/`Δοκίμιο`), 3 large craft tiles (`Ήχος`, `Εικόνα`, `Λοιπά` at `10:16` desktop / `4:3` mobile), plus a custom **500px Photography Gallery (`/other-arts/photography`)** displaying all **55** `@Sipno` photographs with EXIF lightbox, filters, and offline snapshot fallback.
- **Faceted Bilingual Search (`/search`):** Separated **Tags**, **Categories**, and **Through Time** discovery sparks, diacritic-insensitive Greek (`NFD`) + English search, and inherited **`04 / Archive ledger`** (`#journal`) below results.
- **Hardened Zero-Cost Contact Backend & EU GDPR Frontend Guardrails:** Discreet monochrome glass GDPR Cookie Notice (`<= 5%` viewport area, granular modal, 1-click footer withdrawal), Turnstile consent gating, DAVE+R adverse-action fallback & shadow `Content-Security-Policy-Report-Only`, paired with Netlify Functions (`csrf.mts`, `contact.mts`, `submission-created.mts`, `_shared/mail.mts`).

---

## Documentation Suite

### Core Guides (Frontend, Backend & QA)
| Document | Scope |
| :--- | :--- |
| **[Frontend Architecture & Interaction Design (`docs/FRONTEND_ARCHITECTURE.md`)](./docs/FRONTEND_ARCHITECTURE.md)** | Astro 5 rendering, `1.200` Minor-Third `18px` typescale, Figma menu bar & `#BREAD`, Orbital Menu, 4-stage Hero timeline, Double Diamond `/about`, 500px gallery, static `EL/EN` i18n, and form UX. |
| **[Backend, Serverless & Data Architecture (`docs/BACKEND_ARCHITECTURE.md`)](./docs/BACKEND_ARCHITECTURE.md)** | Netlify Functions (`csrf.mts`, `contact.mts`, `photos-500px.mts`), security pipeline, 500px GraphQL + snapshot fallback, WordPress `WPGraphQL` / Seed Studio bridge, SSR `/preview`, and environment variables. |
| **[QA & Verification Handbook (`docs/QA_TESTING.md`)](./docs/QA_TESTING.md)** | Automated security suite (10 vectors), 28-route smoke tests, i18n/link/CLS audits, and desktop/mobile (`1440×900` & `390×844`) browser E2E pass matrix. |
| **[Figma Project Sync (`docs/FIGMA_PROJECT_SYNC.md`)](./docs/FIGMA_PROJECT_SYNC.md)** | Live Figma connection (`olon-502`, `Main-Page-Rev-1`, `104:1451`) and Expected vs. Implemented token/menu mapping. |
| **[Contact Form Setup (`docs/CONTACT_FORM_SETUP.md`)](./docs/CONTACT_FORM_SETUP.md)** | Step-by-step free-tier setup for Cloudflare Turnstile, Brevo/Resend, and Netlify environment variables. |

### Reference & Operations Guides
| Document | Scope |
| :--- | :--- |
| **[Local Run & Netlify Transfer Guide (`docs/LOCAL_AND_NETLIFY_TRANSFER_GUIDE.md`)](./docs/LOCAL_AND_NETLIFY_TRANSFER_GUIDE.md)** | All local run modes and 1-click / CLI Netlify deployment steps. |
| **[EU GDPR & DAVE+R Frontend Resilience (`docs/GDPR_AND_DAVE_R_FRONTEND.md`)](./docs/GDPR_AND_DAVE_R_FRONTEND.md)** | `<= 5%` frosted GDPR cookie bar & preferences modal, Turnstile prior-consent gating, DAVE+R adverse-action fallback (`C-C5`), signal de-correlation (`C-C2`), 500px image fallback (`B-B3`), and shadow CSP (`A-A3`). |
| **[Pre-Launch Hosting & Project Roadmap (`docs/PROJECT_ROADMAP.md`)](./docs/PROJECT_ROADMAP.md)** | Milestone tracker, Section 7 Pre-Launch Hosting Decision Gate, and Section 8 Zero-Cost (`$0.00/mo`) Backend Policy Roadmap. |
| **[Content Model & WordPress Backend (`docs/CONTENT_MODEL_AND_BACKEND.md`)](./docs/CONTENT_MODEL_AND_BACKEND.md)** | Entity schema, `WPGraphQL` contract, and headless WordPress studio setup. |
| **[Operations, Security & Troubleshooting (`docs/OPERATIONS_AND_SECURITY.md`)](./docs/OPERATIONS_AND_SECURITY.md)** | Secret rotation, backup/restore SOPs, and troubleshooting playbook. |
| **[WordPress Backend Quickstart (`wordpress/README.md`)](./wordpress/README.md)** | Docker Compose, LocalWP, and shared PHP host instructions. |

---

## Quick Start & Commands

```powershell
# Install dependencies
npm install

# Run local dev server (Seed Studio works offline; auto-connects to Docker WP if running)
npm run local

# Run full security suite, production build, Netlify pre-flight & 28-route smoke test
node ./scripts/verify-contact-security.mjs
npm run verify

# Serve built production site locally (with Pagefind + local CSRF/Contact/500px proxy)
node ./scripts/preview-dist.mjs --port 4323
```

| Command | Description |
| :--- | :--- |
| `npm run local` | Starts local development server (`astro dev`) with automatic `.env` and WordPress/Seed detection. |
| `npm run build` | Builds `89` static HTML pages (`dist/`), `@astrojs/netlify` SSR function, and Pagefind WASM index. |
| `npm run verify` | Runs `npm run build`, Netlify pre-flight (`verify:netlify`), and 28-route live HTTP smoke test (`verify:local`). |
| `node ./scripts/verify-contact-security.mjs` | Runs all 10 security & delivery assertions on the hardened contact form backend. |
| `node ./scripts/sync-500px-sipno.mjs` | Refreshes the local `src/data/sipno-500px-snapshot.json` snapshot from 500px (`@Sipno`). |
| `npm run netlify:dev` | Runs `npx netlify-cli dev` (`http://localhost:8888`) with Netlify Functions & headers. |
| `npm run netlify:transfer` | Verifies the build and launches guided Netlify CLI deployment. |

---

## Repository Structure

```text
olon-502/
├── docs/                                # Frontend, Backend, QA, Figma Sync, Contact Setup & Ops documentation
├── netlify/functions/                   # csrf.mts, contact.mts, submission-created.mts, photos-500px.mts & _shared/
├── public/                              # favicon.svg, media/crafts/ SVG backdrops & __forms.html
├── scripts/                             # preview-dist.mjs, verify-contact-security.mjs, verify-netlify-ready.mjs, sync-500px-sipno.mjs
├── src/
│   ├── components/                      # SiteHeader, OrbitalMenuModal, OrbitalCanvasBackdrop, ArchiveSearchPanel, ArchiveLedgerSection, CraftCategoryTile, DoubleDiamondJourney, ContactDispatchForm, ui/PillButton, symbols/
│   ├── data/                            # Bilingual catalog, poems, about copy, and sipno-500px-snapshot.json
│   ├── i18n/                            # el.json, en.json (182 paired keys), and static i18n runtime
│   ├── layouts/                         # BaseLayout.astro (View Transitions, SEO, JSON-LD, zero-FOUC theme/locale)
│   ├── lib/                             # fivehundredpx.ts, theme-transition.ts, wp/ (WPGraphQL client + Seed fallback)
│   ├── pages/                           # /, /about, /poems, /publications, /other-arts, /other-arts/photography, /search, /contact, /posts, /categories, /preview
│   └── styles/                          # tokens.css (1.2 Minor-Third 18px scale + glass tokens) & global.css
├── wordpress/                           # Optional Headless WordPress Docker stack, cms-502-core plugin & cms-502-headless theme
├── astro.config.mjs                     # Astro 5 + @astrojs/netlify + @astrojs/sitemap
├── netlify.toml                         # Build config, security headers & immutable caching
└── package.json
```
