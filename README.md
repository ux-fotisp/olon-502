# Olon 502 (`wp-jamstack-cms-502`)

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/ux-fotisp/olon-502)

A minimalist, near-zero-cost **Headless WordPress + Astro 5 Jamstack Content Management System** engineered for **Posts** (prose essays & reflections), **Poems** (lineation-preserved verse & optional spoken-word audio), an **Origin-Story Home Page** (*what this is & how it started*), and an **About Page**—transferable in one click to **Netlify** at **$0–$2/month**.

---

## Architectural Highlights

* **Two-Room Literary Content Model:** Dedicated authoring and reading experiences for **Prose Posts** (`64ch` measure, auto reading time) and **Poems** (`54ch` verse canvas, strict stanza/line-break preservation, italic epigraphs, composition notes, and spoken-word audio readings), unified by shared thematic **Categories** (`neutral`, `terracotta`, `sage`, `slate`, `ink` design tokens).
* **Zero-Plugin-Bloat WordPress Studio (`wordpress/`):** Requires **only free `WPGraphQL`** alongside our bundled `cms-502-core` plugin and `cms-502-headless` (`theme.json`) theme—stripping out comments, XML-RPC, and legacy Gutenberg noise.
* **100% Static Public Delivery + Build-Time Media Mirror:** Public readers never touch the WordPress server. Astro pre-renders all public routes and mirrors WordPress images **and** Poem `.mp3`/`.m4a` audio files into `public/_wp-media/` on Netlify’s Edge CDN.
* **Offline "Seed Studio" Workflow:** `npm run local` and `npm run dev` run out of the box even when Docker/WordPress is offline, seamlessly switching to live `WPGraphQL` data when WordPress is reachable.
* **Passwordless Live Draft Previews (`/preview`):** Single on-demand Netlify Serverless Function rendering unpublished WordPress drafts and Gutenberg autosave revisions via constant-time `hash_equals` token verification (`CMS_502_PREVIEW_SECRET`).
* **Zero-Cost Search, Feeds & Forms:** Static **Pagefind** WASM full-text search (`Cmd/Ctrl + K`), `/rss.xml`, context-aware `robots.txt` & `sitemap-index.xml`, and SSR-safe **Netlify Forms** (`quiet-dispatch`).

---

## Engineering & Architecture Documentation Handbook

| Document | Scope |
| :--- | :--- |
| **[Local Run & Netlify Transfer Guide (`docs/LOCAL_AND_NETLIFY_TRANSFER_GUIDE.md`)](./docs/LOCAL_AND_NETLIFY_TRANSFER_GUIDE.md)** | **Start here:** All 4 local run modes (`npm run local`, `preview`, `verify`, `netlify:dev`) and 3 ways to transfer/deploy to Netlify (1-Click Button, GitHub UI, CLI). |
| **[System Architecture & ADRs (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)** | System topology, Mermaid publish & draft-preview sequence diagrams, **ADR-001 through ADR-007**, Netlify (#1) vs. Vercel (#2) decision, and $0–$2.50/mo cost matrix. |
| **[Content Model & WordPress Backend (`docs/CONTENT_MODEL_AND_BACKEND.md`)](./docs/CONTENT_MODEL_AND_BACKEND.md)** | Entity-relationship diagram, custom fields for Posts/Poems/Home/About/Categories, `WPGraphQL` contract, and Gutenberg writing studio hardening. |
| **[Design System, Frontend & SVG Assets (`docs/DESIGN_SYSTEM_AND_FRONTEND.md`)](./docs/DESIGN_SYSTEM_AND_FRONTEND.md)** | Figma-aligned CSS tokens (`src/styles/tokens.css`), Light/Dark palettes, route SSG/SSR matrix, Pagefind + Netlify Forms architecture, and `symbols-images-draft/` audit. |
| **[Operations, Security & Troubleshooting (`docs/OPERATIONS_AND_SECURITY.md`)](./docs/OPERATIONS_AND_SECURITY.md)** | Environment variable scope rules, security threat-mitigation matrix, backup/restore/migration SOPs, secret rotation, and troubleshooting playbook. |
| **[Project Roadmap (`docs/PROJECT_ROADMAP.md`)](./docs/PROJECT_ROADMAP.md)** | Unified cross-functional PM roadmap across **BackEnd**, **FrontEnd**, **Design**, and **QA** (completed baseline, `v1.0` launch tasks, milestones `M1`–`M4`, and risk register). |
| **[BackEnd QA Audit (`docs/BACKEND_QA_AUDIT.md`)](./docs/BACKEND_QA_AUDIT.md)** | Remaining BackEnd tasks (`BE-01`..`BE-05`), installed QA dependencies (`PHP 8.3`, Docker), 5 remediated defects, and full static + live runtime QA pass matrix. |
| **[WordPress Backend Quickstart (`wordpress/README.md`)](./wordpress/README.md)** | Docker Compose, LocalWP GUI, and ~$2 shared PHP host setup instructions. |

---

## Quick Start (Local)

```powershell
# Smart 1-command local start (auto-creates .env, boots Docker WP if active, or runs Seed Studio)
npm run local
# -> http://localhost:4321
```

### Command Reference (`package.json`)

| Command | Description |
| :--- | :--- |
| `npm run local` | Provisions local `.env` files, starts Docker WordPress if Docker Desktop is running (or falls back to Seed Studio), and launches `astro dev`. |
| `npm run local:frontend` | Starts `astro dev` (`http://localhost:4321`) immediately without checking Docker. |
| `npm run build` | Builds static site (`dist/`), serverless `/preview` function, and **Pagefind** WASM search index. |
| `npm run preview` | Serves the production `dist/` folder + Pagefind search locally at `http://localhost:4321`. |
| `npm run verify` | Runs full production build + Netlify pre-flight audit (`verify:netlify`) + 14-route live HTTP smoke test (`verify:local`). |
| `npm run netlify:dev` | Runs `npx netlify-cli dev` (`http://localhost:8888`) to emulate Netlify Functions & headers locally. |
| `npm run netlify:transfer` | Runs `npm run verify` and launches guided Netlify CLI site linking & deployment. |
| `npm run wp:package` | Packages POSIX-clean `cms-502-core.zip` and `cms-502-headless.zip` into `wordpress/dist-zips/`. |
| `npm run wp:configure` | Configures WordPress **Settings → Jamstack 502** (`frontend_url`, Build Hook, preview secret, `302` redirect) via WP-CLI. |
| `npm run wp:verify` | Runs `php -l` syntax checks and live `WPGraphQL` assertions against `http://localhost:8080/graphql`. |
| `npm run wp:verify:be03` | Validates Mode B (`Caddyfile`, `docker-compose.prod.yml`) + live webhook dispatch, cooldown, Astro SSR `/preview`, and `302` redirect. |
| `npm run wp:backup` | Exports `database.sql`, portable `content.wxr.xml`, and `uploads.tar.gz` into `wordpress/backups/`. |

---

## Repository Structure

```text
olon-502/
├── docs/                                # Complete Lead-Architect & operational handbook suite (6 guides)
├── public/                              # favicon.svg & Netlify Forms static parser skeleton (__forms.html)
├── scripts/                             # start-local.ps1, preview-dist.mjs, verify-netlify-ready.mjs, deploy-netlify.ps1
├── src/
│   ├── components/                      # Header, Footer, EntryCard, CategoryPill, PoemAudioPlayer, SearchModal, Forms
│   ├── layouts/                         # BaseLayout.astro (View Transitions, SEO, JSON-LD, zero-FOUC theme toggle)
│   ├── lib/wp/                          # Typed WPGraphQL client, Zod schemas, Seed Studio fallback & SHA-256 Media Mirror
│   ├── pages/                           # /, /about, /posts, /poems, /categories, /preview (SSR), /rss.xml, /robots.txt, /404
│   └── styles/                          # tokens.css (Figma-mapped CSS custom properties) & global.css
├── symbols-images-draft/                # Vectorized brand symbol draft sheets prepared for Chunk 7A UX art-direction
├── wordpress/
│   ├── docker-compose.yml               # 1-command local WordPress 6.7 + MariaDB + WP-CLI auto-bootstrap
│   ├── graphql-queries.graphql          # Ready-to-run WPGraphQL queries for every entity, unified stream & preview
│   ├── plugins/cms-502-core/            # Zero-dependency Poems CPT, Home/About meta, Studio UX & Netlify shutdown bridge
│   ├── themes/cms-502-headless/         # Calm Gutenberg theme.json writing canvas & headless redirect router
│   └── scripts/                         # bootstrap-wp.sh, package-zips.ps1, verify-graphql.ps1, backup/restore
├── astro.config.mjs                     # Context-aware Astro 5 + @astrojs/netlify + @astrojs/sitemap
├── netlify.toml                         # Schema-validated Netlify build, [dev], [template] & immutable CDN headers
└── package.json
```
