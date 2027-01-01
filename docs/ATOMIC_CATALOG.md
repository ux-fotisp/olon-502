# Atomic Design Catalog (`ΩΛΟΝ 502`)

## Temporal Status Board (Past / Present / Future)

> **Scope:** `Atomic Component Catalog` | **Last Harmonized:** `2027-01-01` | **Master Board:** `docs/PROJECT_ROADMAP.md`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - `ContactDispatchForm`, `NewsletterDispatchForm`, and `ThankYouPage` retired (PR #9) | - `DirectContactBlock` (`src/components/DirectContactBlock.astro`), `MobileAboutOrbit` (`<olon-about-orbit>`, `OBS-01`), `CategoryGateway` (`<olon-category-gateway>`, `OBS-02`) | - `Icon.astro` SVG migration |

Canonical visual component inventory, subatomic foundation tokens, Brad Frost Atomic Design V1 classification, Design-System Layer architecture, YAML pattern contracts, and safe naming/duplication audit for **ΩΛΟΝ 502**.

- **Classification discipline:** Existing directory structure is preserved (no forced Atomic folder dogma). Components are classified strictly by **interface responsibility** (`Atom`, `Molecule`, `Organism`, `Template`, `Page`).
- **System Layers** (orthogonal to Atomic levels; `Foundations/Tokens` is subatomic — *not* a 6th Atomic level):
  - `Core`: Context-agnostic presentation, zero domain/business logic.
  - `Recipe`: Domain-shaped composition with pure props/slots (no direct network/storage/global data fetches).
  - `Smart`: Connected to app state, storage, i18n/theme engines, catalog imports, or serverless/external services.
  - `Snowflake`: Intentional product one-off composition.
- **Evidence markers:** `[OBSERVED]` = verified in repository at the cited path. `[PROPOSED]` = recommendation not yet implemented.
- **Companion map:** Feature traceability links to [FEATURE_MAP.md](./FEATURE_MAP.md).

---

## 1. Subatomic Foundations (Tokens)

Source files: `src/styles/tokens.css` (definitions), `src/styles/global.css` (base rules, typography, `.btn` material, `.editorial-prose`, `.verse-canvas`). Theme switches via `<html data-theme="light|dark">` persisted in `localStorage` (`cms502-theme`).

### 1.1 Semantic Token Inventory (`[OBSERVED]` in `src/styles/tokens.css`)

| Category | Tokens | Light (`:root`) | Dark (`:root[data-theme="dark"]`) |
| :--- | :--- | :--- | :--- |
| **Core Orbital Palette** | `--bg`, `--fg`, `--line`, `--mute` | `#e8e7e2`, `#141414`, `color-mix(fg 18%)`, `color-mix(fg 78%, bg)` | `#141414`, `#e8e7e2`, `color-mix(fg 18%)`, `color-mix(fg 80%, bg)` |
| **Surfaces** | `--surface-paper`, `--surface-card`, `--surface-subtle`, `--surface-hover` | `var(--bg)`, `bg 90% + #fff`, `fg 6% + bg`, `fg 11% + bg` | `var(--bg)`, `bg 90% + #242422`, `fg 7% + bg`, `fg 13% + bg` |
| **Ink** | `--ink-primary`, `--ink-secondary`, `--ink-muted` | `var(--fg)`, `fg 88% + bg`, `fg 74% + bg` | `var(--fg)`, `fg 88% + bg`, `fg 78% + bg` |
| **Borders & Accents** | `--border-hairline`, `--border-strong`, `--accent-primary`, `--accent-primary-soft`, `--shadow-card` | `var(--line)`, `fg 34%`, `#8c462d`, `14%`, `0 4px 20px rgba(20,20,20,.05)` | `var(--line)`, `fg 34%`, `#d89276`, `16%`, `0 6px 24px rgba(0,0,0,.35)` |
| **Category Accents (`[data-accent]`)** | `--cat-bg`, `--cat-ink`, `--cat-border`, `--cat-dot` | 5 themes: `neutral`, `terracotta`, `sage`, `slate`, `ink` | 5 matching dark-mode overrides |
| **Glass & Frosted Surfaces** | `--glass-bg`, `--glass-bg-strong`, `--glass-border`, `--glass-blur`, `--frosted-card-bg`, `--frosted-card-border`, `--frosted-blur` | `bg 78%`, `bg 90%`, `fg 18%`, `blur(16px)`, `rgba(255,255,255,.42)`, `rgba(255,255,255,.65)`, `blur(20px)` | `bg 76%`, `bg 88%`, `fg 20%`, `blur(16px)`, `rgba(28,28,26,.58)`, `rgba(232,231,226,.22)`, `blur(20px)` |
| **75/25 Button Material** | `--btn-bg`, `--btn-bg-solid-fallback`, `--btn-bg-hover`, `--btn-bg-active`, `--btn-ink`, `--btn-ink-active`, `--btn-border`, `--btn-border-hover`, `--btn-border-active`, `--btn-blur`, `--btn-shadow-{sm,md,lg,hover,inset}`, `--btn-cta-{bg,bg-hover,ink,border,shadow,shadow-inset}`, `--btn-disabled-{bg,ink,border}`, `--btn-focus-ring` | Elevated alabaster glass (`rgba(235,234,229,.80)`) + `#1b1b19` CTA | Elevated dark (`rgba(34,34,31,.82)`) + `#e8e7e2` CTA |
| **Typography Families** | `--font-primary` (aliased to `--font-display`, `--font-sans`, `--font-mono`, `--font-serif`, `--display`, `--body`, `--mono`) | `'GFS Neohellenic', sans-serif` (self-hosted WOFF2) | Same |
| **Type Scale (`1.200` Minor Third, `18px` root)** | `--type-scale-ratio`, `--text-2xs`, `--text-xs`, `--text-sm`, `--text-base`, `--text-verse`, `--text-lg`..`--text-6xl` | `1.2`, `0.694rem` (`12.5px`) → `3.583rem` (`64.5px`) | Same |
| **Measures & Containers** | `--measure-prose`, `--measure-verse`, `--container-max`, `--container-narrow`, `--container-wide` | `64ch`, `54ch`, `58rem`, `44rem`, `1440px` | Same |
| **Spacing** | `--space-1`..`--space-9` | `0.35, 0.65, 1, 1.4, 2.1, 3, 4.25, 6, 8.25` rem | Same |
| **Radii** | `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-card-sm`, `--radius-card-md`, `--radius-card-lg`, `--radius-card-xl`, `--radius-btn`, `--radius-pill` | `4px`, `10px`, `16px`, `14px`, `22px`, `28px`, `32px`, `40px`, `999px` | Same |
| **Motion** | `--e`, `--ease-calm` | `cubic-bezier(0.4, 0, 0.2, 1)`, `cubic-bezier(0.22, 1, 0.36, 1)` | Same |

### 1.2 Raw Hardcoded Value Audit (`[OBSERVED]`)

| Observed File Path | Hardcoded Value(s) | Assessment |
| :--- | :--- | :--- |
| `src/components/SiteFooter.astro` | `#141414`, `#e8e7e2`, `#22221f`, `#f0efea`, `#ffffff`, dark `rgba(...)` button shadows | **Intentional inverted surface** (permanent `#141414` dark footer re-scopes `--btn-*`). Candidate to alias from `:root[data-theme="dark"]` tokens instead of duplicating raw values. |
| `src/pages/index.astro` | `#282828`, `#e8e7e2`, `#141414`, `#ffffff`, `#22221f`, `#f0efea`, `#eae9e4`, `#111111`, `#E8E7E2`, `rgba(...)` | **Intentional inverted surfaces** (`.state` and `.row.on` active matrix card). Same duplication opportunity. |
| `src/components/DirectContactBlock.astro` | Uses `--line`, `--surface-subtle`, `--ink-primary`, `--ink-muted`, `--mute`, `--font-serif` | **Token-compliant** — zero hardcoded theme hex literals. |
| `src/components/CraftCategoryTile.astro` | `#141414`, `#e8e7e2`, scrim gradients `rgba(20,20,20,.12/.05/.56)` and `rgba(232,231,226,.08/.04/.58)` | **Partial token drift** — overlay pills duplicate canvas hex values. |
| `src/components/SiteHeader.astro` | `#b8b7b1`, `rgba(232,231,226,.8)`, `rgba(20,20,20,.82)` | **Token drift** — scrolled glass backdrop & hairline literal. |
| `src/components/GdprCookieNotice.astro` | `rgba(20,20,20,.12/.45/.22)` | **Minor shadow/backdrop literals** (surface uses `--frosted-card-*`). |
| `src/components/ArchiveSearchModal.astro` | `rgba(0, 0, 0, 0.22)` | **Minor shadow literal**. |
| `src/pages/other-arts/photography/index.astro` | `rgba(255, 255, 255, 0.25)`, `rgba(14, 14, 14, 0.72)` | **Minor skeleton/overlay literals**. |
| `src/pages/preview.astro` | `#141414`, `#e8e7e2`, `rgba(232,231,226,.14/.78/.84)` | **Updated to monochrome orbital palette** (legacy warm-paper hexes `#faf8f5`, `#1c1b19`, `#d6d1c7`, `#bdb7ad` removed). |
| Across multiple `.astro` files | `border-radius`: `14px`–`40px` literals | **Tokens added** in `src/styles/tokens.css` (`--radius-card-sm/md/lg/xl`, `--radius-btn`); existing component stylesheets can migrate incrementally. |

**Portrait treatment (`[OBSERVED]`):** `src/pages/index.astro` (`.wheel-portrait img`) and global safety rule `src/styles/global.css` (`img[src="/media/about/fotis-portrait.png"]`) both enforce `filter: grayscale(0.7) contrast(1.1);`.

---

## 2. Atomic Inventory Table

**Totals (`[OBSERVED]`):** `28` reusable Astro files (`5` Atoms, `3` Molecules, `19` Organisms/Views, `1` Template) + `24` route files under `src/pages/` (`20` `.astro` pages including `/press`, `/en/press`, `/privacy`, `/cookies`, `/terms` + `4` `.ts` endpoints including `/og/[...slug].png.ts`; `/posts` routes removed and `301`-redirected to `/publications`).

### 2.1 Components & Layout Template (`src/components/`, `src/layouts/`)

| Canonical Name | Observed File Path | Atomic Level | System Layer & Class | Responsibility | Known Consumers | Naming Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ActionButton` | `src/components/ui/PillButton.astro` | `Atom` | `Core` | Polymorphic `<a>` / `<button>` emitting `.btn` 75/25 neumorphic-glass sizes (`sm\|md\|lg`) and variants (`hybrid\|glass\|solid`) | *(0 consumers — bypassed by raw `.btn` CSS)* | `RENAME PROPOSED` |
| `BrandOrbitRingIcon` | `src/components/symbols/BrandOrbitRingIcon.astro` | `Atom` | `Core` | Decorative `38×38` segmented orbital ring SVG using `currentColor` | `SiteHeader` | `OK` |
| `BrandPhiMark` | `src/components/symbols/BrandPhiMark.astro` | `Atom` | `Core` | Brand `Φ` emblem SVG (`LOGO_PATH`) with optional accessible `label` | `OrbitalMenuModal`, `SiteFooter`, `SiteHeader`, `src/pages/about/[slug].astro`, `src/pages/about.astro`, `src/pages/contact.astro` | `OK` |
| `MenuTriggerGlyph` | `src/components/symbols/MenuHexagramIcon.astro` | `Atom` | `Core` | Decorative `Group 55` menu button glyph (`17.27×23.935`, `currentColor`) | `SiteHeader` | `RENAME PROPOSED` |
| `OrbitalSymbolIcon` | `src/components/symbols/OrbitalSymbolIcon.astro` | `Atom` | `Core` | Renders any indexed symbol (`0..39`) from `ORBITAL_SYMBOLS` rotated upright at `144×144` `viewBox` | `ArchiveEntryCard`, `ArchiveLedgerSection`, `ArchiveSearchPanel`, `CraftCategoryTile`, `DoubleDiamondJourney`, `OrbitalMenuModal`, `about.astro`, `about/[slug].astro`, `categories/index.astro`, `contact.astro`, `index.astro`, `other-arts/index.astro`, `other-arts/music/[slug].astro`, `other-arts/photography/index.astro`, `other-arts/photography/[slug].astro`, `poems/index.astro`, `publications/index.astro`, `publications/[slug].astro` | `OK` |
| `CategoryTagLink` | `src/components/CategoryBadgePill.astro` | `Molecule` | `Recipe` | Navigable `/categories/[slug]` pill tinted by `[data-accent]` with optional item count (imports `AccentToken` from `src/types/design-tokens.ts` — layer violation resolved) | `ArchiveEntryCard`, `poems/[slug].astro`, `preview.astro` | `RENAME PROPOSED` |
| `CategoryGateway` | `src/components/CategoryGateway.astro` | `Organism` | `Recipe` | `<olon-category-gateway>` Home Section `02` 3-tile Orbital Triptych (replacing deleted `id="work"`) with arch/capsule silhouette (`999px 999px 24px 24px`), `[↗]` icons, concentric orbital ring backdrop, parametric container-query grid, and `IntersectionObserver`+`rAF` `--p ∈ [-1, +1]` counter-directional scroll kinematics | `HomePageView` | `OK` |
| `CraftCategoryTile` | `src/components/CraftCategoryTile.astro` | `Molecule` | `Recipe` | Full-bleed `10:16` desktop / `4:3` mobile craft portal card with SVG backdrop, scrim, index pill, glyph orb, title, subtitle, and CTA | `src/pages/other-arts/index.astro` | `OK` |
| `VerseAudioPlayer` | `src/components/VerseAudioPlayer.astro` | `Molecule` | `Recipe` | Styled HTML5 `<audio controls preload="metadata">` spoken-word reading block with title aria-label | `poems/[slug].astro`, `preview.astro` | `OK` |
| `ArchiveEntryCard` | `src/components/ArchiveEntryCard.astro` | `Organism` | `Recipe` | Bilingual/editorial archive card for `post` or `poem` `EntrySummary` with glyph, metadata, epigraph, summary, categories, and composition note | `categories/[slug].astro` | `OK` |
| `ArchiveLedgerSection` | `src/components/ArchiveLedgerSection.astro` | `Organism` | `Smart` | Cross-domain `04 / Archive ledger` section accepting optional `rows?: LedgerRow[]` prop with safe default catalog rollup (`MUSIC_CATALOG.length > 0` guarded) | `index.astro`, `search.astro` | `OK` |
| `ArchiveSearchPanel` | `src/components/ArchiveSearchPanel.astro` | `Organism` | `Smart` | Unified archive search input, lazy `/api/search-index.json` loader (zero inline payload), deterministic Greek diacritic/final-sigma folding (`src/lib/search-fold.ts`), Tags/Categories/Time facet pills, live count, and bilingual SSR cards | `ArchiveSearchModal`, `search.astro` | `OK` |
| `ArchiveSearchModal` | `src/components/ArchiveSearchModal.astro` | `Organism` | `Smart` | `<dialog>` wrapper for `ArchiveSearchPanel` with `/` shortcut and `olon:open-search` event | *(0 consumers — orphaned)* | `OK` |
| `DirectContactBlock` | `src/components/DirectContactBlock.astro` | `Organism` | `Core` | Bilingual monochrome orbital direct-email card (`mailto:fotispastrakis@gmail.com`) with progressive clipboard copy button (`aria-live="polite"`) and optional `/rss.xml` hint | `HomePageView`, `AboutPageView`, `contact.astro` | `OK` |
| `DoubleDiamondJourney` | `src/components/DoubleDiamondJourney.astro` | `Organism` | `Smart` | Interactive 4-phase landscape (`960×360`) SVG diagram on desktop (`>= 768px`) + `<olon-about-orbit>` (`MobileAboutOrbit`) below `768px` | `about.astro`, `en/about.astro` | `RENAME PROPOSED` |
| `MobileAboutOrbit` | `src/components/MobileAboutOrbit.astro` | `Organism` | `Smart` | `<olon-about-orbit>` fluid `min-height: 75dvh` mobile stage with Sticky Q1 band (`clamp(148px, 25dvh, 210px)`), 4 circular triggers (`44×44px` hitbox, `56px` center-to-center), `active`/`visited`/`unvisited` state machine (`data-state`), Greek-first 5-line `-webkit-line-clamp` + `Περισσότερα`/`Read more` disclosure, and opacity cross-fade (`0ms` under reduced motion) | `DoubleDiamondJourney` | `OK` |
| `GdprCookieNotice` | `src/components/GdprCookieNotice.astro` | `Organism` | `Smart` | `<=5%` viewport floating cookie capsule + `<dialog id="gdpr-preferences-dialog">` with granular toggle and withdrawal hook | `BaseLayout` | `OK` |
| `MusicEmbedStack` | `src/components/MusicEmbedStack.astro` | `Organism` | `Smart` | Vertical stack of `locale`-aware consent-gated SoundCloud facades swapping to lazy `<iframe>` on `hasExternalConsent()` or `olon:consent-change` | `other-arts/index.astro`, `PressPageView` | `OK` |
| `PressPageView` | `src/components/views/PressPageView.astro` | `Organism` | `Smart` | Single-locale Press & Curatorial Kit view (`locale: 'el' \| 'en'`) with copy-to-clipboard statement/100-word bio, credits, monochrome stills & downloads, verbatim sample poems, SoundCloud links + `MusicEmbedStack`, and editorial reuse/TDM notice | `src/pages/press.astro`, `src/pages/en/press.astro` | `OK` |
| `OrbitalCanvasBackdrop` | `src/components/OrbitalCanvasBackdrop.astro` | `Organism` | `Snowflake` | Persistent (`transition:persist`) full-viewport dual-ring SVG backdrop with `Φ`, 36 deterministic particles, cardinal arcs, and 40 symbols | `BaseLayout` | `OK` |
| `OrbitalMenuModal` | `src/components/OrbitalMenuModal.astro` | `Organism` | `Smart` | Native `<dialog>` 5-node pentagon navigation overlay with hub Search/Contact actions, `EL\|EN` switcher, and `Light\|Dark` toggle | `BaseLayout` | `OK` |
| `PairedDepthBand` | `src/components/PairedDepthBand.astro` | `Organism` | `Recipe` | Monochrome `Paired Depth / Συνδεδεμένο Έργο` footer band linking to anchor poems (`eterofotoi-ilioi`, `proi-on`, `neo-kostoumi`) and `/about` | `other-arts/music/[slug].astro`, `other-arts/photography/index.astro`, `other-arts/photography/[slug].astro` | `OK` |
| `SiteFooter` | `src/components/SiteFooter.astro` | `Organism` | `Smart` | Permanent `#141414` 4-column footer with sitemap links, theme toggle, void trigger, and `[data-open-cookie-settings]` | `BaseLayout` | `OK` |
| `SiteHeader` | `src/components/SiteHeader.astro` | `Organism` | `Smart` | Sticky Figma `104:1451` 3-zone header bar with `#BREAD` subpage trail, `[data-nav-back]`, and `>150vh` scroll auto-hide | `BaseLayout` | `OK` |
| `SystemVoidModal` | `src/components/SystemVoidModal.astro` | `Organism` | `Snowflake` | Full-viewport `502 / Void` interactive Easter-egg `<dialog>` with drifting 40-symbol SVG ring | `BaseLayout` | `RENAME PROPOSED` |
| `BaseLayout` | `src/layouts/BaseLayout.astro` | `Template` | `Smart` | Master HTML shell mounting inline FOUC theme/lang guard, `<ClientRouter />`, canonical/OG/JSON-LD meta, backdrop, header, main slot, footer, and global dialogs | All `18` `.astro` pages (excluding `robots.txt.ts`, `rss.xml.ts`, `api/search-index.json.ts`) | `OK` |

### 2.2 Pages, Inline Snowflakes & Endpoints (`src/pages/`)

| Canonical Name | Observed File Path | Atomic Level | System Layer & Class | Responsibility | Naming Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `HomePage` | `src/pages/index.astro` | `Page` | `Snowflake` | Houses `HomePageView`: `HomeHeroSection`, `ResonanceDialSection` (`#loop`), `OriginRoomsMatrix` (`#systems` with `.wheel-portrait`), `ArchiveLedgerSection`, `HomeStateStrip`, and `DirectContactBlock` | `OK` |
| `AboutPage` | `src/pages/about.astro` | `Page` | `Smart` | Hosts `DoubleDiamondJourney` and `DirectContactBlock` (`#contact`) | `OK` |
| `OriginRoomDossierPage` | `src/pages/about/[slug].astro` | `Page` | `Smart` | Static deep-dive subpages (`/about/olon`, `/about/origin-philosophy`) with chapters, symbol specimens, and sibling switcher | `OK` |
| `ContactPage` | `src/pages/contact.astro` | `Page` | `Core` | Standalone direct-contact wrapper (shadowed on edge by `public/_redirects` `301 /contact /about#contact`) | `OK` |
| `PoemsIndexPage` | `src/pages/poems/index.astro` | `Page` | `Smart` | Bilingual poetry archive index | `OK` |
| `PoemDetailPage` | `src/pages/poems/[slug].astro` | `Page` | `Smart` | `54ch` verse reading sheet with optional `VerseAudioPlayer` and cross-domain links | `OK` |
| `PublicationsIndexPage` | `src/pages/publications/index.astro` | `Page` | `Smart` | Bilingual publications archive index | `OK` |
| `PublicationDetailPage` | `src/pages/publications/[slug].astro` | `Page` | `Smart` | `64ch` publication reading sheet (indexed via unified `/api/search-index.json`) | `OK` |
| `CategoriesIndexPage` | `src/pages/categories/index.astro` | `Page` | `Smart` | Year/category taxonomy directory | `OK` |
| `CategoryDetailPage` | `src/pages/categories/[slug].astro` | `Page` | `Smart` | Filtered archive listing for a single category | `OK` |
| `OtherArtsIndexPage` | `src/pages/other-arts/index.astro` | `Page` | `Smart` | 3-craft portal (`CraftCategoryTile`), `#music` (`MusicEmbedStack`), `#photography`, `#loipa` | `OK` |
| `MusicDetailPage` | `src/pages/other-arts/music/[slug].astro` | `Page` | `Smart` | Chamber music work detail sheet | `OK` |
| `PhotographyGalleryPage` | `src/pages/other-arts/photography/index.astro` | `Page` | `Snowflake` | `@Sipno` 500px gallery with filters, live search, deduplicated refresh, SVG fallback, and inline `PhotoInspectorDialog` | `OK` |
| `PhotographyDetailPage` | `src/pages/other-arts/photography/[slug].astro` | `Page` | `Smart` | Individual 500px / archival photography detail sheet | `OK` |
| `SearchPage` | `src/pages/search.astro` | `Page` | `Smart` | Full-page `ArchiveSearchPanel` + `ArchiveLedgerSection` | `OK` |
| `ThankYouPage` | *(retired)* | `Page` | `Retired` | Removed in PR #9 along with all web forms | `RETIRED` |
| `NotFoundPage` | `src/pages/404.astro` | `Page` | `Snowflake` | Branded 404 screen with orbital ring SVG | `OK` |
| `DraftPreviewPage` | `src/pages/preview.astro` | `Page` | `Smart` | On-demand SSR WordPress draft preview (`prerender = false`) | `OK` |
| `PrivacyPolicyPage` | `src/pages/privacy.astro` | `Page` | `Core` | Bilingual GDPR / Greek Law 4624/2019 & 3471/2006 Privacy Policy (excluded from archive search & sitemap) with `[data-open-cookie-settings]` trigger | `OK` |
| `CookiePolicyPage` | `src/pages/cookies.astro` | `Page` | `Core` | Bilingual ePrivacy Cookie & Storage Policy (excluded from archive search & sitemap) with `[data-open-cookie-settings]` trigger | `OK` |
| `PressPageEl` | `src/pages/press.astro` | `Page` | `Smart` | Greek Press & Curatorial Kit wrapper rendering `PressPageView` (`locale="el"`, reciprocal `hreflang` with `/en/press`, excluded from `/api/search-index.json`) | `OK` |
| `PressPageEn` | `src/pages/en/press.astro` | `Page` | `Smart` | English Press & Curatorial Kit wrapper rendering `PressPageView` (`locale="en"`, reciprocal `hreflang` with `/press`, excluded from `/api/search-index.json`) | `OK` |
| `SearchIndexEndpoint` | `src/pages/api/search-index.json.ts` | `Page` *(Endpoint)* | `Smart` | Emits unified bilingual JSON array of `78` `UnifiedSearchEntry` records (`Cache-Control: public, max-age=0, must-revalidate`) | `OK` |
| `OgImageEndpoint` | `src/pages/og/[...slug].png.ts` | `Page` *(Endpoint)* | `Smart` | Build-time Satori + `@resvg/resvg-js` `1200×630` monochrome split-canvas PNG generator (`32` cards, static `GFS Neohellenic` `.woff` buffers, `loadSystemFonts: false`, NFC normalization, SHA-256 cache) | `OK` |
| `RssEndpoint` | `src/pages/rss.xml.ts` | `Page` *(Endpoint)* | `Smart` | Generates `/rss.xml` feed | `OK` |
| `RobotsEndpoint` | `src/pages/robots.txt.ts` | `Page` *(Endpoint)* | `Smart` | Context-aware `robots.txt` (`Disallow: /` on previews) | `OK` |

### 2.3 Layer Dependency Violations (`[OBSERVED]`)

| # | Component | Layer | Violation | Recommended Fix (`[PROPOSED]`) |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `CategoryBadgePill.astro` (`CategoryTagLink`) | `Recipe` (`Molecule`) | **Resolved:** extracted `AccentToken` to `src/types/design-tokens.ts` and re-exported from `src/lib/wp/types.ts`. | Done |
| 2 | `ArchiveLedgerSection.astro` | `Smart` (`Organism`) | **Resolved:** accepts optional `rows?: LedgerRow[]` prop and guards `MUSIC_CATALOG.length > 0`. | Done |
| 3 | `PillButton.astro` (`ActionButton`) | `Core` (`Atom`) | Has `0` consumers; every caller applies `.btn` / `.figma-pill` / `.glass-anchor-pill` directly on raw `<a>`/`<button>` tags, and `GdprCookieNotice.astro` defines a parallel `.cookie-pill-btn`. | Either adopt `PillButton` incrementally across new/edited components or formally document CSS `.btn` as the primitive Atom. |
| 4 | `ArchiveSearchModal.astro` | `Smart` (`Organism`) | Exists with `0` consumers in `src/`. | Either mount in `BaseLayout.astro` (restoring `/` shortcut) or retire cleanly after approval. |

---

## 3. Pattern Contracts (YAML — All `Core` & `Recipe` Components)

### Core Components (`5`)

```yaml
id: action-button
canonical_name: ActionButton
observed_path: src/components/ui/PillButton.astro
atomic_level: Atom
system_layer: Core
purpose: Polymorphic link/button rendering the global 75% neumorphic / 25% glassmorphic .btn material.
props:
  href: string | undefined # renders <a> when set, <button> otherwise
  size: "'sm' | 'md' | 'lg' (default 'md')"
  variant: "'hybrid' | 'glass' | 'solid' (default 'hybrid')"
  type: "'button' | 'submit' | 'reset' (default 'button')"
  class: string | undefined
  id: string | undefined
  target: string | undefined
  rel: string | undefined
  ariaLabel: string | undefined
  rest: "Record<string, unknown>"
slots:
  default: Button label text and/or inline icon glyphs
events:
  - Native DOM click / focus / keydown passed through via rest attributes
states:
  - rest
  - hover (pointer devices only)
  - active / pressed / selected ([aria-pressed="true"], [aria-selected="true"], [aria-expanded="true"], .is-selected, .is-active, .is-current)
  - solid / ready (.btn--solid, .btn.solid, [data-ready="true"])
  - focus-visible (2px outer ring, 3px offset)
  - disabled / frozen (:disabled, [aria-disabled="true"], [data-ready="false"]:disabled)
  - loading ([aria-busy="true"])
accessibility:
  - Native <button> or <a> semantics
  - forced-colors fallback to ButtonFace / ButtonText
  - prefers-reduced-motion disables transitions and transforms
  - prefers-reduced-transparency swaps backdrop blur for solid fallback
responsive:
  - "Desktop: single-line nowrap, heights 36px (sm) / 44px (md) / 52px (lg)"
  - "<= 620px: white-space normal wrapping, min-heights 1.9rem / 2.222rem / 2.667rem"
```

```yaml
id: brand-orbit-ring-icon
canonical_name: BrandOrbitRingIcon
observed_path: src/components/symbols/BrandOrbitRingIcon.astro
atomic_level: Atom
system_layer: Core
purpose: Decorative 38x38 segmented orbital ring SVG using currentColor.
props:
  class: string | undefined
slots: []
events: []
states:
  - static (rotation controlled by parent consumer CSS)
accessibility:
  - aria-hidden="true"
  - Uses stroke="currentColor" for Light/Dark contrast parity
responsive:
  - Fluid sizing via consumer class; fixed 38x38 default intrinsic dimensions
```

```yaml
id: brand-phi-mark
canonical_name: BrandPhiMark
observed_path: src/components/symbols/BrandPhiMark.astro
atomic_level: Atom
system_layer: Core
purpose: Canonical ΩΛΟΝ Φ brand mark vector rendered from LOGO_PATH.
props:
  class: string | undefined
  label: string | undefined # when set, switches to role="img" with aria-label
slots: []
events: []
states:
  - decorative (label omitted)
  - labeled image (label provided)
accessibility:
  - aria-hidden="true" when decorative
  - role="img" + aria-label when label prop is supplied
  - Uses fill="currentColor"
responsive:
  - Aspect-ratio preserved via viewBox="0 0 1212 1293"
```

```yaml
id: menu-trigger-glyph
canonical_name: MenuTriggerGlyph
observed_path: src/components/symbols/MenuHexagramIcon.astro
atomic_level: Atom
system_layer: Core
purpose: Decorative Figma Group 55 icon inside the top-right menu trigger pill.
props:
  class: string | undefined
slots: []
events: []
states:
  - static
accessibility:
  - aria-hidden="true"
  - Uses fill="currentColor"
responsive:
  - Intrinsic 17.27 x 23.935 scaled via consumer class
```

```yaml
id: orbital-symbol-icon
canonical_name: OrbitalSymbolIcon
observed_path: src/components/symbols/OrbitalSymbolIcon.astro
atomic_level: Atom
system_layer: Core
purpose: Renders an upright symbol glyph (index 0..39) from ORBITAL_SYMBOLS inside a tight 144x144 viewBox.
props:
  index: number (required)
  class: string | undefined
slots: []
events: []
states:
  - static (hover rotation controlled by parent consumer CSS)
accessibility:
  - aria-hidden="true"
  - Uses fill="currentColor"
responsive:
  - Scales cleanly to any square container via viewBox
```

```yaml
id: category-gateway
canonical_name: CategoryGateway
observed_path: src/components/CategoryGateway.astro
atomic_level: Organism
system_layer: Recipe
purpose: Progressive <olon-category-gateway> Home Section 02 3-tile Orbital Triptych replacing retired #work with live reconciled counts (Poems, Publications, Other Arts) and counter-directional scroll kinematics.
props:
  locale: "'el' | 'en' (default 'el')"
  sectionId: "string (default 'gateway')"
slots: []
events:
  - IntersectionObserver + rAF passive scroll driver computing --p in [-1, +1] (disabled under prefers-reduced-motion)
accessibility:
  - Single semantic <a> arch/capsule tiles with role="listitem" inside role="list", zero nested interactive elements, crisp :focus-visible outline
  - Decorative concentric SVG backdrop and [↗] glyph marked aria-hidden="true"
responsive:
  - "Parametric CSS grid + @container gateway (max-width: 560px) staggered trio (zero hardcoded tablet breakpoint)"
```

### Recipe Components (`4`)

```yaml
id: category-tag-link
canonical_name: CategoryTagLink
observed_path: src/components/CategoryBadgePill.astro
atomic_level: Molecule
system_layer: Recipe
purpose: Navigable pill linking to /categories/[slug] tinted with one of 5 semantic accent themes.
props:
  name: string (required)
  slug: string (required)
  accentToken: "'neutral' | 'terracotta' | 'sage' | 'slate' | 'ink' (default 'neutral')"
  count: number | undefined
slots: []
events:
  - Standard anchor navigation to /categories/{slug}
states:
  - rest (per data-accent light/dark palette)
  - hover (translateY(-1px), border shifts to --cat-dot)
  - with-count / without-count
accessibility:
  - Decorative dot uses aria-hidden="true"
  - Tabular numerals for optional count
  - Inherits global :focus-visible outline
responsive:
  - inline-flex pill wraps naturally inside flex containers
```

```yaml
id: craft-category-tile
canonical_name: CraftCategoryTile
observed_path: src/components/CraftCategoryTile.astro
atomic_level: Molecule
system_layer: Recipe
purpose: Tall portal card linking to a discipline section on /other-arts with monochrome SVG backdrop and frosted footer panel.
props:
  href: string (required)
  titleEl: string (required)
  titleEn: string (required)
  titleI18nKey: string | undefined
  subtitleEl: string (required)
  subtitleEn: string (required)
  subtitleI18nKey: string | undefined
  indexLabel: string (required)
  count: number (required)
  glyphIndex: number (required)
  bgSrc: string (required)
  tone: "'dark' | 'light' (default 'dark')"
slots: []
events:
  - Standard anchor navigation to href
states:
  - rest (tone dark | light)
  - hover / focus-visible (translateY(-6px), image scale(1.045), glyph orb rotates 90deg, CTA inverts)
accessibility:
  - Decorative backdrop img has alt=""
  - Decorative scrim and glyph orb have aria-hidden="true"
  - Bilingual title/subtitle toggle via data-lang-el/data-lang-en or data-i18n
responsive:
  - "> 820px: aspect-ratio 10 / 16"
  - "<= 820px: aspect-ratio 4 / 3"
```

```yaml
id: verse-audio-player
canonical_name: VerseAudioPlayer
observed_path: src/components/VerseAudioPlayer.astro
atomic_level: Molecule
system_layer: Recipe
purpose: Accessible HTML5 audio playback strip for poems that include spoken-word recordings.
props:
  audioUrl: string (required)
  poemTitle: string (required)
slots: []
events:
  - Native HTMLMediaElement playback events
states:
  - metadata loaded / buffering / playing / paused (browser-native controls)
accessibility:
  - <aside> carries aria-label="Spoken-word reading of {poemTitle}"
  - Decorative indicator dot has aria-hidden="true"
  - Fallback text inside <audio>
  - Localized via data-i18n="poems.spokenWordReading" ("Ηχητική ανάγνωση" / "Spoken-word reading")
responsive:
  - 100% fluid width, fixed 36px control height
```

```yaml
id: archive-entry-card
canonical_name: ArchiveEntryCard
observed_path: src/components/ArchiveEntryCard.astro
atomic_level: Organism
system_layer: Recipe
purpose: Editorial list card representing a WordPress post or poem EntrySummary with symbol medallion, metadata, epigraph, summary, categories, and composition note.
props:
  entry: EntrySummary (required)
  showEntityBadge: boolean (default true)
slots: []
events:
  - Standard anchor navigation to entry.uri and category slugs
states:
  - post variant
  - poem variant (accent entity tag, 54ch summary measure, optional epigraph/audio indicator/compositionNote)
  - hover (inverted medallion fills, glyph rotates 90deg, arrow slides in)
accessibility:
  - Semantic <article> with <time datetime={entry.date}>
  - Duplicate decorative glyph link marked aria-hidden="true" and tabindex="-1"
responsive:
  - "> 520px: 2-column grid (44px medallion + content)"
  - "<= 520px: single-column stack with 36px medallion"
```

---

## 4. Naming & Duplication Audit

### 4.1 Exact Duplicates & Orphaned Units (`[OBSERVED]`)
- **`PillButton.astro` vs raw CSS `.btn` / `.figma-pill` / `.glass-anchor-pill`:** `PillButton.astro` has `0` imports across `src/`; raw elements carry the CSS classes directly. `GdprCookieNotice.astro` also declares a parallel `.cookie-pill-btn` micro-button.
- **`ArchiveSearchModal.astro` (orphaned):** Exists in `src/components/` with `0` imports while `/search` mounts `ArchiveSearchPanel.astro` directly.
- **`src/pages/contact.astro` (shadowed):** Built statically into `dist/contact.html`, while `public/_redirects` redirects `/contact` → `/about#contact` with HTTP `301`.

### 4.2 Near-Duplicates (Visual Similarity vs. Semantic Equivalence)
| Pair | Similarities | Semantic Difference | Action |
| :--- | :--- | :--- | :--- |
| `ArchiveEntryCard.astro` vs `ArchiveLedgerSection.astro` (`.j` row) | Both list dated literary entries with `OrbitalSymbolIcon` and arrow hover rotation | `ArchiveEntryCard` is a multi-line editorial WP entry card with categories/epigraph; `.j` is a single-row cross-domain pill summary | **Keep distinct** (only pass `rows` prop into `ArchiveLedgerSection`). |
| `DirectContactBlock.astro` | Unified single direct-contact organism used across `/`, `/en`, `/about`, `/en/about`, and `/contact` | Replaces retired `ContactDispatchForm.astro` and `NewsletterDispatchForm.astro` | **Active baseline** (zero forms, zero server state). |
| `OrbitalCanvasBackdrop.astro` vs `SystemVoidModal.astro` vs `src/pages/404.astro` | All three render the `2687×2687` 40-symbol orbital ring SVG | Ambient persistent backdrop vs interactive `502` Easter-egg dialog vs static HTTP 404 screen | **Optional later extraction** of shared `<OrbitalRingSvg />` Atom only if geometry diverges. |

### 4.3 Safe Migration / Rename Proposal Table (NO Breaking Changes Executed)

| Observed Name / Path | Issue | Proposed Canonical Name | Priority | Breaking? |
| :--- | :--- | :--- | :--- | :--- |
| `src/components/ui/PillButton.astro` | Named after geometric shape (`Pill`) instead of trigger responsibility | `src/components/ui/ActionButton.astro` | Medium | No (currently `0` consumers) |
| `src/components/CategoryBadgePill.astro` | Shape suffix (`Pill`) + conflates badge vs navigable link | `src/components/CategoryTagLink.astro` | Low | Yes (4 consumers) |
| `src/components/symbols/MenuHexagramIcon.astro` | Named after SVG geometry (`Hexagram`) instead of navigation role | `src/components/symbols/MenuTriggerGlyph.astro` | Low | Yes (1 consumer) |
| `DirectContactBlock.astro` *(completed)* | Replaced retired `NewsletterDispatchForm` & `ContactDispatchForm` | `src/components/DirectContactBlock.astro` | Done | PR #9 |
| `src/components/DoubleDiamondJourney.astro` | Named after diagram metaphor rather than biographical narrative role | `src/components/BiographyPhaseDiagram.astro` | Low (optional) | Yes (1 consumer) |
| `src/components/SystemVoidModal.astro` | Metaphor `Void` instead of dialog responsibility | `src/components/SystemInterruptionDialog.astro` | Low (optional) | Yes (1 consumer) |

---

## 5. Human-Review Gates

Decisions requiring explicit human approval before any implementation or refactoring:

1. **Breaking file renames (§4.3):** Confirm which (if any) of the 6 rename proposals should be executed.
2. **Orphaned `ArchiveSearchModal.astro` (`F-21`):** Choose to mount in `BaseLayout.astro` (enabling global `/` shortcut) or delete cleanly.
3. **Global button Atom strategy (§2.3):** Decide whether to migrate raw `.btn` markup to `PillButton` / `ActionButton` incrementally or keep CSS `.btn` as the official primitive and retire the unused Astro wrapper.
4. **Token cleanup & `preview.astro`:** Approve introducing `--radius-card-*` tokens (`22px`–`40px`), replacing raw hex literals in `CraftCategoryTile.astro` and `SiteHeader.astro`, and updating `src/pages/preview.astro` from legacy `#faf8f5`/`#1c1b19` to `--bg`/`--fg`.
5. **Bilingual label fix in `VerseAudioPlayer.astro`:** Approve adding Greek `data-i18n` for `"Spoken-word reading"`.
6. **Legal & GDPR handoff (`F-19`, `F-20`):** Confirm production `{{SITE_URL}}`, `{{CONTACT_EMAIL}}`, `{{MAIL_PROVIDER_NAME}}`, `__Host-wlon_csrf` copy parity, `/cookies` target, footer `/privacy` link placement, and whether to gate `500px` images behind `hasExternalConsent()`.
7. **Missing automated stress fixtures:** No Playwright/axe-core automated test currently asserts missing-translation fallback, ultra-long Greek string wrapping (`<= 390px`), or `prefers-reduced-motion` runtime snapshots (the browser matrix in [QA_TESTING.md](./QA_TESTING.md) remains manual).
