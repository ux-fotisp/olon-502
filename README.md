# Olon 502 (`wp-jamstack-cms-502`)

A minimalist, near-zero-cost **Headless WordPress + Astro 5 Jamstack Content Management System** built for **Posts** (prose essays & reflections), **Poems** (stanza-preserved verse & optional spoken-word audio), an **Origin-Story Home Page** (*what this is & how it started*), and an **About Page**—deployed on **Netlify** at **$0–$2/month**.

---

## Key Capabilities

* **Calm Two-Room Editorial Model:** Dedicated authoring and reading experiences for **Prose Posts** (`64ch` measure, auto reading time) and **Poems** (`54ch` verse canvas, strict stanza/line-break preservation, italic epigraphs, composition notes, and spoken-word audio readings), connected by shared thematic **Categories** (`neutral`, `terracotta`, `sage`, `slate`, `ink` design tokens).
* **Zero-Plugin-Bloat WordPress Backend (`wordpress/`):** Requires **only free `WPGraphQL`** plus our bundled `cms-502-core` plugin and `cms-502-headless` theme—stripping out comments, XML-RPC, and legacy Gutenberg clutter.
* **100% Static Public Delivery + Build-Time Media Mirror:** Public readers never hit the WordPress server. Astro pre-renders all public routes and mirrors WordPress images **and** Poem `.mp3`/`.m4a` audio files directly onto Netlify’s immutable Edge CDN.
* **Offline "Seed Studio" Mode:** Frontend `npm run dev` and `npm run build` work immediately even when WordPress/Docker is offline, seamlessly switching to live `WPGraphQL` data when connected.
* **Passwordless Live Draft Previews (`/preview`):** Single on-demand Netlify Serverless Function rendering unpublished WordPress drafts and Gutenberg autosaves via constant-time token verification (`CMS_502_PREVIEW_SECRET`).
* **Zero-Cost Search & Reader Dispatches:** Static **Pagefind** WASM full-text search (`Cmd/Ctrl + K`), combined `/rss.xml` feed, `sitemap-index.xml`, and zero-code **Netlify Forms** (`quiet-dispatch`).

---

## Documentation Index

* **[Architecture & Platform Decision (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)** — End-to-end system diagram, Netlify (#1) vs. Vercel (#2) UX designer comparison, near-zero-cost hosting breakdown, and solutions to classic headless WordPress traps.
* **[Content Model & WordPress Backend (`docs/CONTENT_MODEL_AND_BACKEND.md`)](./docs/CONTENT_MODEL_AND_BACKEND.md)** — Entity-relationship schema, custom fields for Posts/Poems/Home/About/Categories, `WPGraphQL` contract, and backup/restore/verification runbooks.
* **[Design System & Jamstack Frontend (`docs/DESIGN_SYSTEM_AND_FRONTEND.md`)](./docs/DESIGN_SYSTEM_AND_FRONTEND.md)** — Figma-aligned CSS Design Tokens (`src/styles/tokens.css`), route & component inventory, Light/Dark reading mode, and Seed Studio UX workflow.
* **[Project Status & Upcoming Roadmap (`docs/ROADMAP_AND_NEXT_STEPS.md`)](./docs/ROADMAP_AND_NEXT_STEPS.md)** — Complete checklist of completed work (Chunks 1–6) and the plan for Chunk 7 (custom UX design pass for Home & About + live Netlify & cloud WordPress go-live).
* **[WordPress Setup Quickstart (`wordpress/README.md`)](./wordpress/README.md)** — Docker Compose, LocalWP, and ~$2 shared PHP host installation instructions.

---

## Quick Start

### 1. Run the Jamstack Frontend Locally
```powershell
npm install
npm run dev
# Opens http://localhost:4321 (uses Seed Studio automatically if WordPress is not running)
```

### 2. Build Static Production Output + Pagefind Search Index
```powershell
npm run build
npm run preview
```

### 3. (Optional) Start the Local $0 Headless WordPress Studio (Docker Desktop)
```powershell
cd wordpress
Copy-Item .env.example .env
docker compose up -d
# WP Admin:  http://localhost:8080/wp-admin
# GraphQL:   http://localhost:8080/graphql
```

---

## Repository Structure

```text
olon-502/
├── docs/                                # Complete architecture, content model, UX token & roadmap docs
├── public/                              # Static assets, favicon.svg, & Netlify Forms __forms.html skeleton
├── src/
│   ├── components/                      # Header, Footer, EntryCard, CategoryPill, PoemAudioPlayer, SearchModal, Forms
│   ├── layouts/                         # BaseLayout.astro (View Transitions, SEO, JSON-LD, zero-FOUC theme toggle)
│   ├── lib/wp/                          # Typed WPGraphQL client, Zod schemas, Seed Studio fallback & Media Mirror
│   ├── pages/                           # /, /about, /posts, /poems, /categories, /preview (SSR), /rss.xml, /404
│   └── styles/                          # tokens.css (Figma-mapped CSS variables) & global.css
├── wordpress/
│   ├── docker-compose.yml               # 1-command local WordPress 6.7 + MariaDB + WP-CLI auto-bootstrap
│   ├── graphql-queries.graphql          # Ready-to-run WPGraphQL queries for every entity & preview
│   ├── plugins/cms-502-core/            # Zero-dependency Poems CPT, Home/About meta, Studio UX & Netlify bridge
│   ├── themes/cms-502-headless/         # Calm Gutenberg theme.json writing canvas & headless redirect router
│   └── scripts/                         # bootstrap-wp.sh, package-zips.ps1, verify-graphql.ps1, backup/restore
├── astro.config.mjs                     # Astro 5 + @astrojs/netlify + @astrojs/sitemap
├── netlify.toml                         # Schema-validated Netlify build, esbuild functions & CDN caching headers
└── package.json
```
