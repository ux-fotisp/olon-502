# System Architecture — Olon 502 (`wp-jamstack-cms-502`)

## 1. Architectural Vision

**Olon 502** is a minimalist, near-zero-cost **Headless WordPress + Jamstack Content Management System** dedicated to **Posts** (prose essays & reflections), **Poems** (stanza-preserved verse & optional spoken-word audio), an **Origin-Story Home Page** (*what this is & how it started*), and an **About Page**.

The system separates **private editorial authoring** from **public reading**:
1. **Private Authoring Studio (Headless WordPress):** Runs only when editors are writing or when Netlify runs a static build. Requires **zero paid plugins** (only free open-source `WPGraphQL` + our custom `cms-502-core` plugin and `cms-502-headless` theme).
2. **Public Reading Experience (Astro 5 on Netlify Free Tier):** Pre-renders 100% of public pages into static HTML, CSS, and mirrored media assets at build time. Public visitors **never touch the WordPress server**.

```mermaid
flowchart LR
  subgraph WP["1. Headless WordPress Studio (wordpress/)"]
    Admin["Decluttered wp-admin Studio"]
    Entities["Posts · Poems · Home · About · Categories"]
    Plugin["cms-502-core Plugin"]
    Theme["cms-502-headless Theme (theme.json)"]
    GQL["WPGraphQL (/graphql)"]

    Admin --> Entities
    Plugin --> Entities
    Theme --> Admin
    Entities --> GQL
  end

  subgraph Build["2. Astro 5 Jamstack Pipeline"]
    Client["Typed WPGraphQL Client + Seed Fallback"]
    Mirror["Build-Time Image & Poem Audio Mirror"]
    Pages["Static HTML + RSS + Sitemap"]
    PF["Pagefind WASM Search Index"]
    PreviewFn["Serverless /preview Function"]
  end

  subgraph Edge["3. Netlify Free Tier ($0/mo CDN)"]
    CDN["Global Atomic Edge CDN"]
    Forms["Netlify Forms (quiet-dispatch)"]
  end

  Plugin -->|"Non-blocking Shutdown Build Hook"| Client
  GQL -->|"Fetch Content"| Client
  GQL -->|"Download Images & Audio"| Mirror
  Client --> Pages
  Mirror --> Pages
  Pages --> PF --> CDN
  Pages --> CDN
  Admin -.->|"Token-Signed Preview Link"| PreviewFn
  PreviewFn -.->|"cms502DraftPreview(id, token)"| GQL
```

---

## 2. Platform Decision: Why Netlify (#1) Over Vercel (#2) for a UX Designer

Both Netlify and Vercel were evaluated specifically for **UX designer usability** and a **near-zero cost (`$0` target)** budget:

| Criterion | #1 Netlify (Selected — Free Plan) | #2 Vercel (Hobby Plan) |
| :--- | :--- | :--- |
| **Monthly Cost & Commercial Rights** | **$0/mo** — Commercial, brand, & monetized projects **allowed**; hard caps prevent surprise bills | **$0/mo** — Strictly non-commercial/personal **only** ($20/seat/mo Pro required for commercial use) |
| **Zero-Code UX Utilities** | **Built-in Netlify Forms** (`data-netlify="true"`) & **Branch Split Testing** (A/B test layouts without backend code) | Requires custom API routes + external database/email providers for forms |
| **Dashboard Mental Model** | Publishing-centric (`Deploys`, `Forms`, `Build Hooks`, `Split Tests`, `Domains`) | Developer/compute-centric (`Fluid Compute`, serverless CPU metrics) |
| **Preview Review UX** | Deploy Preview Drawer (annotated screenshots & comments) | Vercel Toolbar (best-in-class spatial comments, but team collaboration requires paid Pro) |

---

## 3. How Olon 502 Solves the 4 Classic "Cheap Headless WordPress" Bottlenecks

Running Headless WordPress on a **$0 local setup** (Docker / LocalWP) or a **~$2/month budget PHP host** normally introduces four operational traps. Olon 502 eliminates all four in code:

### A. Build-Time Image & Poem Audio Mirroring (`src/lib/wp/media-mirror.ts`)
* **The Trap:** Most headless sites still point `<img>` and `<audio>` tags at `https://wp-host/wp-content/uploads/...`, which breaks if local WordPress is turned off or loads slowly from a budget PHP server.
* **Our Solution:** During `npm run build`, Astro scans all featured images, inline Gutenberg `src`/`srcset` images, **and Poem spoken-word `.mp3`/`.m4a` audio files**, downloads them into `public/_wp-media/<hash>-<name>.<ext>`, and serves them directly from **Netlify’s immutable Edge CDN**.

### B. Shutdown-Dispatched Netlify Webhooks (`class-netlify-sync.php`)
* **The Trap:** Standard WordPress debounce plugins rely on `WP-Cron` (`wp_schedule_single_event`), which only fires when a *future visitor* loads a WordPress URL. Because public traffic hits Netlify (not WordPress), scheduled builds can sit stuck indefinitely after an author closes their browser tab.
* **Our Solution:** `cms-502-core` watches both post status transitions and `_cms502_*` custom meta mutations (handling Gutenberg’s two-request save lifecycle) and dispatches a non-blocking HTTP POST to the Netlify Build Hook during PHP’s `shutdown` phase.

### C. Passwordless Token-Verified Draft Previews (`cms502DraftPreview` + `/preview`)
* **The Trap:** Querying unpublished drafts in `WPGraphQL` normally requires storing WordPress admin Application Passwords in frontend environment variables.
* **Our Solution:** `class-graphql-api.php` exposes `cms502DraftPreview(id: Int!, token: String!)`, verified in constant time via `hash_equals` against `CMS_502_PREVIEW_SECRET`—overlaying newer Gutenberg autosave revisions automatically while exposing zero WordPress login credentials to Netlify.

### D. Zero-Cost Full-Text Search (`Pagefind` + Dev Fallback)
* **The Trap:** WordPress `/?s=` search requires a live PHP/MySQL server, while hosted SaaS search (Algolia) adds recurring cost and complexity.
* **Our Solution:** Post-build `pagefind --site dist` generates tiny static WASM search chunks across all Posts, Poems, and About pages for **$0.00/month**, paired with `/api/search-index.json` so `Cmd/Ctrl + K` search also works seamlessly during `npm run dev`.

---

## 4. Near-Zero-Cost Hosting Matrix ($0.00 – $2.50 / Month)

| Layer | Provider | Monthly Cost | Notes |
| :--- | :--- | :--- | :--- |
| **Jamstack Frontend & Global CDN** | Netlify Free Plan | **$0.00** | Atomic deploys, HTTPS, global CDN |
| **Draft Preview Serverless Route** | Netlify Functions (Free Tier) | **$0.00** | Only runs when an editor clicks *Preview* in WordPress |
| **Reader Signup / Note Capture** | Netlify Forms (Free Tier) | **$0.00** | Static `quiet-dispatch` form with Akismet + honeypot |
| **Full-Text Search** | Pagefind (Static WASM) | **$0.00** | Runs 100% from static CDN files |
| **Headless WordPress Option A** | Local Docker Compose or LocalWP | **$0.00** | Run locally while writing; zero public attack surface |
| **Headless WordPress Option B** | Oracle Cloud Always-Free VPS | **$0.00** | 24/7 cloud `wp-admin` behind Cloudflare Zero Trust |
| **Headless WordPress Option C** | Budget Shared PHP Host | **~$1.99 – $2.50** | Zero-maintenance 24/7 cloud `wp-admin` for multiple editors |
