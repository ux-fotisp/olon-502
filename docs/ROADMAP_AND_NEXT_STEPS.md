# Project Status, Completed Work & Upcoming Roadmap — Olon 502

This document tracks **everything completed so far (Chunks 1–6)** and **everything planned next (Chunk 7 & Future Horizon)** for **Olon 502 (`wp-jamstack-cms-502`)**.

---

## 1. Completed Work (Chunks 1–6 — 100% Built & Verified)

### Backend — Headless WordPress Writing Studio (`wordpress/`)
- [x] **Chunk 1 — Core Plugin, Headless Theme & Edge-Case Hardening**
  - Separated **Posts (`post`)** and **Poems (`poem`)** as distinct entities sharing thematic **Categories (`category`)** with 5 semantic design tokens (`neutral`, `terracotta`, `sage`, `slate`, `ink`).
  - Added Verse-first Gutenberg poem authoring, *Epigraph*, *Composition Note*, *Spoken-Word Audio Reading* media picker, and whitespace preservation.
  - Added automatic reading-time computation on prose Posts.
  - Added design-agnostic semantic fields for the **Home** landing page (*Hero Headline*, *What This Is*, *How It Started*, *Primary CTA*, *Curated Entries*) and **About** page (*Lead Statement*, *Colophon*).
  - Decluttered `wp-admin` into a calm **502 Writing Studio** (removed Comments, pingbacks, XML-RPC, legacy widget blocks, and dashboard noise).
  - Engineered PHP `shutdown`-dispatched Netlify Build Hook triggers (solving the headless `WP-Cron` trap across both block and custom-field edits), internal Gutenberg permalink normalization, unified `cms502Entries` GraphQL queries, and passwordless token-verified `cms502DraftPreview(id, token)`.
  - Packaged upload-ready bundles: `wordpress/dist-zips/cms-502-core.zip` and `cms-502-headless.zip`.
- [x] **Chunk 2 — Content Portability & Verification Scripts**
  - Created 1-command `backup-content.ps1` (`.sql`, portable `.wxr.xml` for *Tools → Import*, and `uploads.tar.gz`), `restore-content.ps1`, and `verify-graphql.ps1` live GraphQL smoke test suite.

### Frontend — Astro 5 + Netlify Jamstack (`src/`, `public/`, `netlify.toml`)
- [x] **Chunk 3 — Astro 5 + Netlify Foundation & Build-Time Media Mirror**
  - Configured `astro.config.mjs`, schema-validated `netlify.toml`, and typed `WPGraphQL` client (`src/lib/wp/`) with automatic offline **Seed Studio** fallback.
  - Built `src/lib/wp/media-mirror.ts` to download and cache **both WordPress images and Poem `.mp3`/`.m4a` audio files** into `public/_wp-media/` at build time.
- [x] **Chunk 4 — Literary Design Tokens & Core Reading Views**
  - Built Figma-aligned CSS Custom Properties (`src/styles/tokens.css` & `global.css`) with Light Paper / Dark Evening modes, `64ch` prose vs. `54ch` poetry typography, and Astro View Transitions.
  - Implemented `/posts`, `/posts/[slug]`, `/poems`, `/poems/[slug]`, `/categories`, and `/categories/[slug]`.
- [x] **Chunk 5 — Semantic Starter Pages for `Home` & `About`**
  - Wired `/` (`src/pages/index.astro`) to `cms502HomePage` (*What This Is*, *How It Started*, *Curated Reading*) and `/about` (`src/pages/about.astro`) to `cms502AboutPage` using clean modular slots ready for visual art-direction, plus `/404`.
- [x] **Chunk 6 — Serverless Draft Preview, Static Search, RSS/SEO & Netlify Forms**
  - Built `/preview` (`prerender = false` Netlify Function) rendering live unpublished WordPress drafts & Gutenberg autosaves.
  - Integrated **Pagefind** static WASM full-text search (`Cmd/Ctrl + K` modal + dev JSON fallback), `/rss.xml`, `sitemap-index.xml`, JSON-LD structured data, and SSR-safe **Netlify Forms** (`public/__forms.html` + `ReaderSubscribeForm.astro` + `/thank-you`).
- [x] **Local Execution & Netlify Transferability Automation (Chunks A–D)**
  - Pre-provisioned gitignored `.env` and `wordpress/.env` + smart 1-command launcher `scripts/start-local.ps1` (`npm run local`).
  - Added offline production preview & 14-route HTTP smoke verifier `scripts/preview-dist.mjs` (`npm run preview` & `npm run verify:local`).
  - Added Netlify context-aware URLs, staging-safe `src/pages/robots.txt.ts`, 1-click `[template]` WordPress webhook provisioning in `netlify.toml`, pre-flight validator `scripts/verify-netlify-ready.mjs` (`npm run verify:netlify`), and guided CLI transfer script `scripts/deploy-netlify.ps1` (`npm run netlify:transfer`).

---

## 2. Planned Next Steps (Chunk 7 — UX Design Pass & Production Go-Live)

### Phase 7A — Custom UX & Visual Design Pass (`Home` & `About`)
Because the data plumbing for **Home** and **About** is already 100% wired, the upcoming UX design phase focuses purely on visual storytelling, layout choreography, and brand expression:

1. **Home Landing Page Art-Direction (`src/pages/index.astro`):**
   - Craft the bespoke visual narrative introducing **what Olon 502 is** and **how it started** (e.g., editorial split-column or scroll-paced manifesto layout, custom typographic hierarchy, signature visual motif/illustration, and curated reading showcase).
2. **About Page Visual Design (`src/pages/about.astro`):**
   - Design the final About page composition (author/project voice, portrait or archival imagery treatment, colophon typography, and reader correspondence experience).
3. **Figma Token & Webfont Refinement (`src/styles/tokens.css`):**
   - Lock final display/body webfont pairings (e.g., self-hosted WOFF2 editorial serif & sans), fine-tune light/dark paper contrast, and polish micro-transitions.

### Phase 7B — Live Netlify & Headless WordPress Deployment ($0 – $2/mo)
1. **Connect GitHub (`ux-fotisp/olon-502`) to Netlify Free Plan:**
   - Import `https://github.com/ux-fotisp/olon-502` in Netlify (`netlify.toml` auto-configures `npm run build` and `dist`).
   - Verify initial live deploy on `*.netlify.app` (runs immediately using Seed Studio even before WordPress is connected).
   - In Netlify **Forms**, click **Enable form detection** once to activate `quiet-dispatch`.
2. **Provision Near-Zero-Cost Headless WordPress Studio:**
   - Choose production WordPress mode:
     - **Option A ($0/mo):** Local Docker / LocalWP + temporary Cloudflare Tunnel during builds.
     - **Option B ($0/mo):** Always-Free Cloud VPS behind `cms.<yourdomain>`.
     - **Option C (~$2/mo):** Budget shared PHP host (`cms.<yourdomain>`) using `wordpress/dist-zips/cms-502-core.zip` & `cms-502-headless.zip` + free `WPGraphQL`.
3. **Connect WordPress ↔ Netlify Webhooks & Draft Preview:**
   - Create a **Netlify Build Hook** (`WordPress 502 Publish`) and paste it into **WordPress → Settings → Jamstack 502**.
   - Add `WP_GRAPHQL_URL` and `CMS_502_PREVIEW_SECRET` in **Netlify → Environment variables**.
   - Enable **Headless Public Redirect** in WordPress so stray visitors to the WP subdomain redirect cleanly to the Netlify site.
   - Verify end-to-end flow: *Draft in WordPress → Click Preview (`/preview`) → Click Publish → Live Netlify CDN update in ~30s*.

---

## 3. Future Horizon Ideas (Optional Post-Launch Backlog)

* **Additional Simplistic Entities:** Register new writing rooms (such as *Fragments*, *Short Stories*, or *Letters*) declaratively via the `cms_502_extra_entities` filter in `class-cpt-poems.php`.
* **Layout A/B Testing via Netlify Split Testing:** Test experimental typography or homepage compositions on a secondary Git branch using Netlify’s zero-code Split Testing slider.
* **Automated Social OpenGraph Cards:** Generate minimalist typographic OG share cards for individual Poems and Posts at build time.
* **Custom Domain & DNS:** Attach the production domain in Netlify with automatic Let’s Encrypt SSL.
