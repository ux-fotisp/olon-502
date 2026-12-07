# Design System & Jamstack Frontend — Olon 502

The Jamstack frontend is built with **Astro 5** and `@astrojs/netlify` at the repository root, using semantic HTML, Astro View Transitions (`<ClientRouter />`), and a **Figma-aligned CSS Custom Property token layer**—keeping templates clean, readable, and approachable for a UX designer without utility-class clutter.

---

## 1. Design Token Architecture (`src/styles/tokens.css`)

All visual decisions are centralized in [`src/styles/tokens.css`](../src/styles/tokens.css) so colors, typography, reading widths, and spacing map 1:1 to Figma Variables:

* **Surface & Ink Tokens (Light Paper & Dark Evening Modes):**
  * `--surface-paper`, `--surface-card`, `--surface-subtle`, `--surface-hover`
  * `--ink-primary`, `--ink-secondary`, `--ink-muted`
  * `--border-hairline`, `--border-strong`, `--accent-primary`
  * Theme state is stored in `localStorage` (`cms502-theme`) and applied before first paint in `BaseLayout.astro` to prevent flash of unstyled theme across page transitions.
* **Editorial Typography & Distinct Measures:**
  * `--font-serif` (literary reading & verse stack), `--font-sans` (UI metadata & navigation), `--font-mono` (technical badges & shortcuts).
  * `--measure-prose: 64ch` — Comfortable long-form essay line width.
  * `--measure-verse: 54ch` — Intimate poetic framing where line breaks and stanza spacing (`white-space: pre-wrap`) carry structural weight.
* **5 Semantic Category Accent Tokens (`[data-accent="..."]`):**
  * `neutral` · `terracotta` · `sage` · `slate` · `ink`
  * Automatically theme `<CategoryPill />` badges, category cards, and category headers in both light and dark modes.

---

## 2. Frontend Routes & Components Inventory

### Pages (`src/pages/`)
| Route | File | Rendering Mode | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `src/pages/index.astro` | Static (SSG) | **Home Landing Page** wired to `cms502HomePage` (*Hero*, *What This Is*, *How It Started*, *Curated Reading*, *Newsletter*). Modular semantic starter ready for Chunk 7 visual design. |
| `/about` | `src/pages/about.astro` | Static (SSG) | **About Page** wired to `cms502AboutPage` (*Lead Statement*, *Story*, *Artwork*, *Colophon*, *Contact/Subscribe*). Modular semantic starter ready for Chunk 7 visual design. |
| `/posts` | `src/pages/posts/index.astro` | Static (SSG) | Prose archive with instant client-side Category filter chips. |
| `/posts/[slug]` | `src/pages/posts/[slug].astro` | Static (SSG) | Distraction-free prose reader (`64ch`), reading time, category pills, `BlogPosting` JSON-LD, and adjacent post links. |
| `/poems` | `src/pages/poems/index.astro` | Static (SSG) | Poetry Room archive with Category filter chips and spoken-word audio indicators. |
| `/poems/[slug]` | `src/pages/poems/[slug].astro` | Static (SSG) | Dedicated Poetry Canvas (`54ch`), italic epigraph, `<PoemAudioPlayer />`, whitespace-locked `.verse-canvas`, composition note colophon, and adjacent poem links. |
| `/categories` | `src/pages/categories/index.astro` | Static (SSG) | Directory of shared thematic Categories accented by each category’s semantic token. |
| `/categories/[slug]` | `src/pages/categories/[slug].astro` | Static (SSG) | Unified chronological stream of **both Posts and Poems** in that category with `All` / `Posts` / `Poems` filter tabs. |
| `/preview` | `src/pages/preview.astro` | **Serverless SSR (`prerender = false`)** | Passwordless live WordPress draft & autosave preview via `cms502DraftPreview(id, token)` with `no-store` headers. Supports `/preview?demo=poem` & `/preview?demo=post` in local dev. |
| `/rss.xml` | `src/pages/rss.xml.ts` | Static (SSG) | Combined chronological RSS 2.0 feed of published Posts and Poems. |
| `/thank-you` | `src/pages/thank-you.astro` | Static (SSG) | Confirmation page for non-AJAX Netlify Form submissions. |
| `/404` | `src/pages/404.astro` | Static (SSG) | Calm recovery screen served automatically by Netlify on missing URLs. |

### Shared Components (`src/components/`)
* `Header.astro` — Minimalist masthead (`502`), primary navigation, `⌘K` search trigger, dev-only data-source badge (`Live WP` vs. `Seed Studio`), and Light/Dark reading toggle.
* `Footer.astro` — Quiet colophon with live published Post & Poem counts and RSS link.
* `EntryCard.astro` — Context-aware summary card adapting its layout for a **Post** vs. a **Poem**.
* `CategoryPill.astro` — Token-styled thematic pill (`data-accent`).
* `PoemAudioPlayer.astro` — Accessible spoken-word audio player for Poems with `audioUrl`.
* `SearchModal.astro` — `Cmd/Ctrl + K` `<dialog>` powered by **Pagefind** WASM full-text search in production and `/api/search-index.json` in `astro dev`.
* `ReaderSubscribeForm.astro` + `public/__forms.html` — SSR-safe zero-code **Netlify Forms** (`quiet-dispatch`) integration with Akismet & honeypot spam protection.

---

## 3. Offline "Seed Studio" UX Design Workflow

You do **not** need WordPress or Docker running to design or iterate on the frontend UI:
* When `npm run dev` or `npm run build` runs, [`src/lib/wp/client.ts`](../src/lib/wp/client.ts) probes `WP_GRAPHQL_URL` (`http://localhost:8080/graphql` by default).
* If WordPress is offline—or if `WP_FORCE_SEED=true` is set in `.env`—the client automatically serves the rich literary dataset in [`src/lib/wp/seed.ts`](../src/lib/wp/seed.ts) (3 Posts, 4 Poems, 4 Categories, Home origin story, and About page).
* As soon as WordPress is online, the exact same templates render live `WPGraphQL` content and mirror uploaded media automatically.
