# Content Model & Headless WordPress Backend — Olon 502

All WordPress backend code lives in [`wordpress/`](../wordpress/) and requires **only one third-party plugin (`WPGraphQL`)** alongside our custom `cms-502-core` plugin and `cms-502-headless` theme.

---

## 1. Entity-Relationship Model

```mermaid
erDiagram
  CATEGORY ||--o{ POST : "categorizes"
  CATEGORY ||--o{ POEM : "categorizes"

  POST {
    int databaseId PK
    string slug
    string title
    string excerpt
    richtext content
    image featuredImage
    int readingTimeMins
    boolean isFeatured
    datetime date
  }

  POEM {
    int databaseId PK
    string slug
    string title
    richtext verseContent
    string epigraph
    string compositionNote
    string audioUrl
    boolean preserveWhitespace
    boolean isFeatured
    image featuredImage
    datetime date
  }

  HOME_PAGE {
    int pageId PK
    string heroHeadline
    string heroSubheadline
    richtext whatThisIs
    richtext howItStarted
    string primaryCtaLabel
    string primaryCtaPath
    json curatedEntryIds
    richtext extraContent
  }

  ABOUT_PAGE {
    int pageId PK
    string title
    string leadStatement
    richtext content
    image featuredImage
    string colophonNote
  }

  CATEGORY {
    int databaseId PK
    string slug
    string name
    string description
    string accentToken
    int totalEntriesCount
  }
```

---

## 2. Entities & Editorial Fields Reference

### A. Posts (`post` — Prose Essays & Reflections)
* **Editor UX:** Distraction-free Gutenberg prose blocks (`paragraph`, `heading`, `quote`, `pullquote`, `list`, `image`, `gallery`, `separator`, `code`, `embed`).
* **Custom Fields (`Post.postFields` in GraphQL):**
  * `readingTimeMins` *(Int)* — Automatically computed from word count (~200 wpm) whenever a post is saved.
  * `isFeatured` *(Boolean)* — Marks the post as a candidate for the Home landing page.

### B. Poems (`poem` — Custom Post Type)
* **Editor UX:** Opens directly into a `core/verse` stanza block with serif literary styling (`theme.json` + `editor-style.css`) and hides 60+ legacy WordPress widgets.
* **Custom Fields (`Poem.poemFields` in GraphQL):**
  * `epigraph` *(String, optional)* — Quiet italic dedication or epigraph rendered above the first stanza.
  * `compositionNote` *(String, optional)* — Place/date colophon rendered beneath the final stanza (e.g., `"Athens, Winter 2026"`).
  * `audioUrl` *(String URL, optional)* — Integrated WordPress Media Library audio picker for attaching `.mp3`/`.m4a` spoken-word author readings.
  * `preserveWhitespace` *(Boolean, default `true`)* — Locks stanza line breaks and leading indentation on the frontend.
  * `isFeatured` *(Boolean)* — Marks the poem as a candidate for the Home landing page.

### C. Shared Thematic Categories (`category`)
* Shared across **both** `Posts` and `Poems`.
* **Custom Fields (`Category.categoryFields` in GraphQL):**
  * `accentToken` *(String)* — One of 5 Figma-mapped design tokens: `neutral`, `terracotta`, `sage`, `slate`, or `ink`.
  * `totalEntriesCount` *(Int)* — Combined count of published Posts + Poems in that category.

### D. Singleton Pages (`Home` & `About` — Decoupled for Future Visual Design)
* **Home Landing Page (`RootQuery.cms502HomePage`):**
  * Configured automatically on the WordPress Static Front Page (or page with slug `home`).
  * Exposes `heroHeadline`, `heroSubheadline`, `whatThisIs` (HTML), `howItStarted` (HTML), `primaryCtaLabel`, `primaryCtaPath`, `extraContent` (freeform Gutenberg blocks), and `curatedEntries` (hand-picked Posts/Poems, falling back automatically to featured/recent entries).
* **About Page (`RootQuery.cms502AboutPage`):**
  * Configured automatically on the page with slug `about`.
  * Exposes `title`, `leadStatement`, `content` (Gutenberg blocks), `featuredImageUrl`, `featuredImageAlt`, and `colophonNote`.

---

## 3. Calm Writing Studio (`wp-admin`) & Security Hardening

Implemented in `class-studio-ux.php` and `class-netlify-sync.php`:
* **Comments & Pingbacks Disabled Everywhere:** Removed from database defaults, post types, Admin Sidebar, and Admin Bar—eliminating comment spam maintenance.
* **XML-RPC Disabled & Version Headers Stripped:** Reduces brute-force and scanner surface area.
* **502 Writing Studio Dashboard Widget:** Replaces WordPress promotional news feeds with live Post/Poem/Category counts, 1-click *+ Write a Post*, *+ Compose a Poem*, *Edit Home (Origin Story)*, and *Edit About* buttons, plus `WPGraphQL` & Netlify webhook health indicators.
* **Internal Gutenberg Link Normalizer:** Any internal WordPress permalink inserted inside Gutenberg (`http://localhost:8080/...` or `https://cms.domain.com/...`) is automatically rewritten during GraphQL queries to clean relative Jamstack paths (`/posts/<slug>`, `/poems/<slug>`, `/categories/<slug>`, `/about`, `/`), while leaving `/wp-content/uploads/...` URLs intact for build-time media mirroring.

---

## 4. Backend Operational Commands

Run from the repository root (`C:\Users\fotis\Projects\wp-jamstack-cms-502`):

| Task | Command | Output / Purpose |
| :--- | :--- | :--- |
| **Start Local $0 WP Studio** | `cd wordpress && docker compose up -d` | Boots MariaDB + WP 6.7 + auto-installs `WPGraphQL`, theme, plugin, & starter content at `http://localhost:8080/wp-admin` |
| **Build Uploadable `.zip`s** | `npm run wp:package` | Generates POSIX-clean `wordpress/dist-zips/cms-502-core.zip` and `cms-502-headless.zip` for LocalWP or cloud hosts |
| **Run Live GraphQL Smoke Test** | `npm run wp:verify` | Runs `php -l` syntax checks + tests all 10 GraphQL queries & token-guarded preview auth |
| **Backup DB, XML & Media** | `npm run wp:backup` | Snapshots `database.sql`, portable `content.wxr.xml` (for *Tools → Import*), and `uploads.tar.gz` into `wordpress/backups/` |
| **Restore Backup** | `powershell -File ./wordpress/scripts/restore-content.ps1` | Restores latest snapshot (supports `-NewSiteUrl` domain search-replace) |

Full GraphQL queries ready for the WordPress GraphiQL IDE live in [`wordpress/graphql-queries.graphql`](../wordpress/graphql-queries.graphql).
