# System Architecture & Architectural Decision Records — Olon 502

## 1. Executive Summary & System Topology

**Olon 502 (`wp-jamstack-cms-502`)** is a decoupled, near-zero-cost **Headless WordPress + Astro 5 Jamstack Content Management System** engineered for a minimalist literary publication featuring **Posts** (prose), **Poems** (lineation-locked verse & spoken-word audio), an **Origin-Story Home Page** (*what this is & how it started*), and an **About Page**.

```mermaid
flowchart LR
  subgraph WP["1. Private Authoring Plane (Headless WordPress)"]
    Admin["Calm wp-admin Writing Studio"]
    Entities["Posts · Poems · Home · About · Categories"]
    Plugin["cms-502-core Plugin"]
    Theme["cms-502-headless Theme (theme.json)"]
    GQL["WPGraphQL (/graphql)"]

    Admin --> Entities
    Plugin --> Entities
    Theme --> Admin
    Entities --> GQL
  end

  subgraph Build["2. Build & Edge Compilation Plane (Astro 5)"]
    Client["Typed WPGraphQL Client + Zod + Seed Studio"]
    Mirror["SHA-256 Image & Poem Audio Mirror (/_wp-media/)"]
    SSG["Static HTML + RSS + Sitemap + Context robots.txt"]
    PF["Pagefind WASM Search Indexer"]
    PreviewFn["Serverless /preview Function (esbuild)"]
  end

  subgraph Edge["3. Public Delivery Plane (Netlify Free Tier — $0/mo)"]
    CDN["Global Atomic Edge CDN"]
    Forms["Netlify Forms Static Endpoint (/__forms.html)"]
  end

  Plugin -->|"PHP shutdown Build Hook POST"| Client
  GQL -->|"Typed Content Nodes"| Client
  GQL -->|"Original Media Binaries"| Mirror
  Client --> SSG
  Mirror --> SSG
  SSG --> PF --> CDN
  SSG --> CDN
  Admin -.->|"Token-Signed Preview Link"| PreviewFn
  PreviewFn -.->|"cms502DraftPreview(id, token)"| GQL
```

---

## 2. End-to-End Runtime Sequence Diagrams

### A. Editorial Publish Lifecycle (Gutenberg Two-Phase Save → Atomic CDN Swap)

```mermaid
sequenceDiagram
  actor Editor as Author (wp-admin)
  participant WP as WordPress + cms-502-core
  participant Hook as Netlify Build Hook
  participant CI as Netlify Build (Astro 5)
  participant CDN as Netlify Global CDN

  Editor->>WP: Click Publish / Update (Phase 1: REST block save)
  WP->>WP: Mark deploy_queued_for_shutdown = true
  WP->>Hook: PHP shutdown -> Non-blocking POST (sets 15s cooldown transient)
  Editor->>WP: Gutenberg Phase 2 (meta-box-loader=1 custom fields save)
  WP->>WP: Save _cms502_* meta (epigraph, audio, origin story)
  Hook->>CI: Queue & start `npm run build`
  CI->>WP: POST /graphql (Posts, Poems, Categories, Home, About)
  WP-->>CI: Normalized HTML (internal links rewritten) + media URLs
  CI->>WP: Download /wp-content/uploads/* images & poem audio
  CI->>CI: Write public/_wp-media/<sha256>-<name>.<ext>
  CI->>CI: Pre-render static routes + run `pagefind --site dist`
  CI->>CDN: Atomic deploy upload & instant live cutover
```

### B. Passwordless Live Draft Preview Lifecycle (`/preview`)

```mermaid
sequenceDiagram
  actor Editor as Author (wp-admin)
  participant WP as WordPress (cms-502-core)
  participant Fn as Netlify Function (/preview)
  participant GQL as WPGraphQL (cms502DraftPreview)

  Editor->>WP: Click "Preview" on Draft or Unsaved Edit
  WP-->>Editor: Redirect to /preview?id=301&type=poem&token=<SECRET>
  Editor->>Fn: GET /preview?id=301&token=<SECRET>
  Fn->>Fn: Set Cache-Control: private, no-store + X-Robots-Tag: noindex
  Fn->>GQL: query cms502DraftPreview(id: 301, token: <SECRET>)
  GQL->>GQL: Constant-time hash_equals() token check
  GQL->>GQL: Check wp_get_post_autosave(301) for newer Gutenberg revision
  GQL-->>Fn: Return merged draft/autosave payload
  Fn-->>Editor: Render live Poem / Post / Home / About preview with status ribbon
```

---

## 3. Architectural Decision Records (ADRs)

### ADR-001: Decoupled Headless WordPress + Astro 5 Static-First Hybrid Architecture
* **Context:** The project requires WordPress’s familiar editorial UX for prose and poetry while achieving instant load times, zero server maintenance under reader traffic, and near-zero monthly cost.
* **Decision:** Use WordPress strictly as a private writing studio (`WPGraphQL`) and **Astro 5** (`output: 'static'` + `@astrojs/netlify`) to pre-render all public pages statically while compiling only `/preview` as an on-demand serverless function.
* **Consequences:** Public visitors never touch PHP/MySQL; TTFB is served from edge cache worldwide; WordPress can run locally ($0) or on ultra-low-cost hosting without impacting reader UX.

### ADR-002: Netlify Free Tier (#1) Selected Over Vercel Hobby (#2)
* **Context:** We needed to choose between Netlify and Vercel ranked by UX-designer usability and near-zero cost.
* **Decision:** Standardize on **Netlify** as the primary platform.
* **Rationale & Trade-offs:** Netlify’s $0 Free tier permits commercial/brand projects and enforces hard caps (zero surprise bills), whereas Vercel’s $0 Hobby plan legally forbids commercial use ($20/mo/seat Pro required). Netlify also provides built-in zero-code HTML form capture (**Netlify Forms**) and branch **Split Testing** out of the box.

### ADR-003: Zero-Paid-Plugin WordPress Schema (`WPGraphQL` + `cms-502-core`)
* **Context:** Headless WordPress setups frequently accumulate 6–10 plugins (ACF Pro, CPT UI, Yoast GraphQL, webhook plugins, CORS plugins), increasing cost and update fragility.
* **Decision:** Require **only one external plugin (`WPGraphQL`)** and codify all CPTs (`poem`), native REST/meta boxes, GraphQL resolvers, admin decluttering, link rewriting, and Netlify webhooks inside a single version-controlled plugin (`cms-502-core`) + minimal `theme.json` theme (`cms-502-headless`).
* **Consequences:** $0 plugin licensing cost forever, 100% Git-tracked schema reproducibility, and a calm, distraction-free writing canvas.

### ADR-004: PHP `shutdown` Webhook Dispatch Over Passive `WP-Cron`
* **Context:** WordPress’s `wp_schedule_single_event()` only executes when a subsequent HTTP request hits WordPress. On a headless CMS where 100% of public traffic goes to Netlify, closing the browser tab after hitting *Publish* leaves `WP-Cron` jobs stranded.
* **Decision:** Track both `transition_post_status` and `_cms502_*` meta updates, then fire a non-blocking `wp_remote_post()` to Netlify during PHP’s `shutdown` hook guarded by a short cooldown transient.
* **Consequences:** Builds trigger reliably immediately after database writes commit, even with zero public traffic to WordPress.

### ADR-005: Deterministic Build-Time Media Mirroring (`/_wp-media/`) for Images & Audio
* **Context:** Poems can include spoken-word `.mp3`/`.m4a` audio readings alongside featured/inline images. Hotlinking `/wp-content/uploads/` breaks when local WordPress is offline and leaks the backend hostname.
* **Decision:** `src/lib/wp/media-mirror.ts` downloads all referenced `/wp-content/uploads/` images and audio during `astro build` into content-addressed `public/_wp-media/<sha256>-<name>.<ext>` files served with `immutable` 1-year CDN cache headers.
* **Consequences:** Total runtime independence from WordPress for all text, imagery, and audio.

### ADR-006: Constant-Time Token Draft Previews (`cms502DraftPreview`)
* **Context:** Standard `WPGraphQL` draft queries require WordPress user authentication (Application Passwords), which is cumbersome and risky to store in frontend cloud environments.
* **Decision:** Expose `cms502DraftPreview(id: Int!, token: String!)` validated via `hash_equals()` against `CMS_502_PREVIEW_SECRET`, with automatic `wp_get_post_autosave()` revision overlay.
* **Consequences:** 1-click *Preview* from Gutenberg works out of the box without exposing WordPress admin credentials.

### ADR-007: Figma-Aligned CSS Custom Properties Over Utility-First CSS
* **Context:** UX designers iterate most effectively when code tokens mirror Figma Variable collections directly (`--surface-paper`, `--ink-primary`, `--measure-prose`, `--measure-verse`, `[data-accent="terracotta"]`).
* **Decision:** Centralize all design tokens in `src/styles/tokens.css` paired with scoped Astro component styles, zero external CSS framework build binaries, and offline **Seed Studio** fallback data (`src/lib/wp/seed.ts`).
* **Consequences:** Sub-2-second production builds, effortless visual redesigns (such as the upcoming Chunk 7 Home & About art-direction pass), and native light/dark reading modes.

---

## 4. Infrastructure Economics ($0.00 – $2.50 / Month)

| Component | Tier | Monthly Cost | Included Capacity |
| :--- | :--- | :--- | :--- |
| **Netlify Hosting, SSL, CDN, Functions & Forms** | Netlify Free | **$0.00** | Atomic deploys, HTTPS, serverless `/preview`, static forms |
| **Pagefind Full-Text Search** | Open-Source Static WASM | **$0.00** | Unlimited client-side searches, zero API bills |
| **WPGraphQL + `cms-502-core`** | Open-Source / In-Repo | **$0.00** | Zero paid plugin subscriptions |
| **WordPress Host (Mode A / B / C)** | Local Docker / Free VPS / Shared PHP | **$0.00 – $2.50** | Zero public reader load hits WordPress |
