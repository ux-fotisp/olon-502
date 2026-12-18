# Design System, Frontend Engineering & Visual Assets — Olon 502

Technical and UX-engineering specification for the **Astro 5** frontend (`src/`, `public/`), Figma-aligned CSS token architecture, dual-engine search, Netlify Forms skeleton, and draft brand symbol assets.

---

## 1. Design Token Specification (`src/styles/tokens.css`)

All visual tokens live in [`src/styles/tokens.css`](../src/styles/tokens.css) and switch instantaneously via `<html data-theme="light|dark">` before first paint (`BaseLayout.astro`).

### Surface & Ink Palette
| CSS Custom Property | Light Paper Mode (Default) | Dark Evening Mode (`[data-theme="dark"]`) | Semantic Role |
| :--- | :--- | :--- | :--- |
| `--surface-paper` | `#faf8f5` | `#141312` | Primary reading canvas |
| `--surface-card` | `#ffffff` | `#1b1a18` | Elevated cards & dialogs |
| `--surface-subtle` | `#f2efe9` | `#22201d` | Audio player, subscribe box, pills |
| `--ink-primary` | `#1c1b19` | `#ede9e1` | Body prose, verse stanzas, headings |
| `--ink-secondary` | `#4a4741` | `#bdb7ad` | Excerpts, epigraphs, secondary copy |
| `--ink-muted` | `#736e65` | `#8e887e` | Dates, reading time, colophons |
| `--border-hairline` | `#e4dfd6` | `#2b2925` | Section dividers & card hairlines |
| `--accent-primary` | `#9e5338` | `#d6896c` | Interactive hover, focus ring, poetry cues |

### Typography & Reading Measures
* **Families:**
  * `--font-serif`: `"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif`
  * `--font-sans`: `"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  * `--font-mono`: `"JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, monospace`
* **Measures:**
  * `--measure-prose: 64ch` — Applied via `.reading-column` to Essays/Posts, Home, and About.
  * `--measure-verse: 54ch` — Applied via `.verse-column` to Poems, paired with `.verse-canvas` (`white-space: pre-wrap`, `line-height: 1.95`) so every line break, stanza space, and leading indent authored in WordPress is preserved verbatim.

### Semantic Category Accent Tokens (`[data-accent="*"]`)
Synchronized 1:1 with `CMS_502_Content_Meta::ACCENT_TOKENS` in WordPress:
* `neutral` (Warm Paper/Stone)
* `terracotta` (Warm Clay `#a65a3e` / `#d6896c`)
* `sage` (Quiet Botanical `#4f6b58` / `#7ca388`)
* `slate` (Evening Harbor `#4b596b` / `#8298b2`)
* `ink` (Monochrome Editorial `#1c1b19` / `#ede9e1`)

---

## 2. Route, Rendering & Search Indexing Matrix

| Route | Source File | Output Mode | Data Loader | Pagefind Indexed? | SEO / Special Headers |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | `src/pages/index.astro` | Static SSG | `getHomePage()` | Excluded *(hub)* | `WebSite` JSON-LD |
| `/about` | `src/pages/about.astro` | Static SSG | `getAboutPage()` | **Yes** (`entity:About`) | Canonical + OG tags |
| `/posts` | `src/pages/posts/index.astro` | Static SSG | `getUnifiedEntries({ entityType: 'post' })` | Excluded *(listing)* | Client category filter |
| `/posts/[slug]` | `src/pages/posts/[slug].astro` | Static SSG | `getAllPosts()` | **Yes** (`entity:Post`) | `BlogPosting` JSON-LD |
| `/poems` | `src/pages/poems/index.astro` | Static SSG | `getUnifiedEntries({ entityType: 'poem' })` | Excluded *(listing)* | Client category filter |
| `/poems/[slug]` | `src/pages/poems/[slug].astro` | Static SSG | `getAllPoems()` | **Yes** (`entity:Poem`) | `CreativeWork` (`Poetry`) JSON-LD |
| `/categories` | `src/pages/categories/index.astro` | Static SSG | `getAllCategories()` | Excluded *(listing)* | Token-accented cards |
| `/categories/[slug]` | `src/pages/categories/[slug].astro` | Static SSG | `getUnifiedEntries({ categorySlug })` | Excluded *(listing)* | `All` / `Posts` / `Poems` tabs |
| `/preview` | `src/pages/preview.astro` | **Serverless SSR (`prerender = false`)** | `getDraftPreview(id, token)` | Excluded | `Cache-Control: private, no-store`, `noindex` |
| `/rss.xml` | `src/pages/rss.xml.ts` | Static XML | `getUnifiedEntries()` | N/A | RSS 2.0 auto-discovered in `<head>` |
| `/robots.txt` | `src/pages/robots.txt.ts` | Static TXT | Netlify `CONTEXT` env | N/A | `Disallow: /` on non-prod previews; `Sitemap:` on prod |
| `/api/search-index.json` | `src/pages/api/search-index.json.ts` | Static JSON | `getUnifiedEntries()` | N/A | Dev-mode search fallback |
| `/thank-you` | `src/pages/thank-you.astro` | Static SSG | None | Excluded | `noindex` form fallback |
| `/404` | `src/pages/404.astro` | Static (`dist/404.html`) | None | Excluded | Automatic Netlify CDN 404 page |

---

## 3. Dual-Engine Search & SSR-Safe Netlify Forms

1. **Instant Search (`src/components/ArchiveSearchModal.astro` & `ArchiveSearchPanel.astro`):**
   * Triggered via the header search button or `Cmd/Ctrl + K`, or navigated directly on `/search`.
   * Separates Discovery Sparks into **Tags**, **Categories**, and **Through Time**, and inherits `ArchiveLedgerSection.astro` (`04 / Archive ledger`).
   * Dynamically imports `/pagefind/pagefind.js` (`/* @vite-ignore */`) at runtime in production builds (`npm run build`) for full-text WASM search with highlighted `<mark>` excerpts, falling back to `/api/search-index.json` during `npm run dev`.
2. **Netlify Forms with Hybrid SSR (`public/__forms.html` + `NewsletterDispatchForm.astro`):**
   * Because `@astrojs/netlify` attaches an SSR function for `/preview`, AJAX POSTs to `/` would be intercepted by SSR rather than Netlify’s form handler.
   * `public/__forms.html` registers the static `quiet-dispatch` and `olon-contact` schemas at deploy time, and `NewsletterDispatchForm.astro` submits URL-encoded (`application/x-www-form-urlencoded`) payloads directly to `/__forms.html` (with `netlify/functions/submission-created.mts` forwarding submissions to `fotispastrakis@gmail.com`).

---

## 4. Brand Symbol Drafts Audit (`symbols-images-draft/`)

An engineering audit of [`symbols-images-draft/`](../symbols-images-draft/) identified two raw vectorized emblem sheets prepared for our upcoming **Chunk 7A (Home & About Custom UX Design Pass)**:

| File | Dimensions / `viewBox` | Generator | Size | Engineering Notes for Chunk 7A |
| :--- | :--- | :--- | :--- | :--- |
| `symbols-batch.svg` | `2752 x 1536` | `visioncortex VTracer 1.0.0` | ~129 KB | High-density traced `<path>` sheet (`fill="#000000"`) containing circular/emblem motifs. |
| `Symbols-batch-2.svg` | `2752 x 1536` | `visioncortex VTracer 1.0.0` | ~337 KB | Secondary multi-motif traced sheet on a `2752x1536` artboard. |

### Recommended Extraction Pattern for Chunk 7A
Rather than embedding the raw 129–337 KB full-artboard traces directly into HTML:
1. Isolate the chosen emblem `<path>` elements into dedicated tight `viewBox` SVGs under `src/components/symbols/` (e.g., `SymbolMark.astro`).
2. Simplify path anchor density with `svgo` (targeting **< 4 KB** per symbol).
3. Replace hardcoded `fill="#000000"` with `fill="currentColor"` so every symbol adapts automatically to `--ink-primary` / `--accent-primary` across Light Paper and Dark Evening themes.
