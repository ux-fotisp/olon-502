# Frontend Architecture & Interaction Design (`ΩΛΟΝ 502`)

## Temporal Status Board (Past / Present / Future)

> **Scope:** `Frontend Architecture & Routing` | **Last Harmonized:** `2027-01-01` | **Master Board:** `docs/PROJECT_ROADMAP.md`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - `@astrojs/netlify`, `ContactDispatchForm`, `NewsletterDispatchForm`, `/thank-you`, `/posts`, and Pagefind retired | - Astro 5 + `@astrojs/cloudflare` (`ASSETS`-only), `DirectContactBlock.astro`, `public/_headers`/`_redirects`, `src/middleware.ts`, `33` static OG PNGs, `OBS-01` (`<olon-about-orbit>`), `OBS-02` (`<olon-category-gateway>`) | - Pre-launch CSP enforcement after live report review |

This document is the complete technical reference for the **ΩΛΟΝ 502** frontend built with **Astro 5**, self-hosted **`GFS Neohellenic`** typography, monochrome glassmorphism tokens, static bilingual JSON i18n (`EL` / `EN`), and Figma-aligned interaction design.

---

## 1. Tech Stack & Rendering Model

| Layer | Implementation | Notes |
| :--- | :--- | :--- |
| **Framework** | Astro `5.x` (`output: 'static'` + `@astrojs/cloudflare`) | `96` pre-rendered static HTML pages; only `/preview` and `/api/photos-500px` run on demand on Cloudflare Workers |
| **View Transitions** | `<ClientRouter />` (`astro:transitions`) | Smooth client-side navigation with lifecycle re-binding on `astro:page-load` and zero-FOUC theme/locale sync on `astro:after-swap` |
| **Typography** | Self-hosted `@fontsource/gfs-neohellenic` (`400`, `400i`, `700`, `700i`) | Pre-bundled Greek + Latin WOFF2 subsets (`235.5 KB` total); zero runtime external font requests |
| **Styling System** | Native scoped Astro `<style>` + CSS Custom Properties (`src/styles/tokens.css`, `src/styles/global.css`) | Strict `1.200` Minor-Third modular scale anchored to `18px` root `rem`; Light (`#E8E7E2`) & Dark (`#141414`) monochrome palettes |
| **Client Search** | Lazy-loaded unified static `/api/search-index.json` (`79` items; `132.1 KB` raw / `35.2 KB` gzip / `28.6 KB` brotli; Pagefind retired) | Shared deterministic Greek diacritic, polytonic, dialytika & final/lunate-sigma folding (`src/lib/search-fold.ts`) + single bilingual `EL`/`EN` index (no `html[lang]` split) |

---

## 2. Design Tokens & Typography (`1.200` Minor-Third Scale)

Root `html { font-size: 18px; }` (`src/styles/global.css`) drives every typographic token in `src/styles/tokens.css`:

| Token | Value (`rem`) | Rendered (`px`) | Usage |
| :--- | :--- | :--- | :--- |
| `--text-2xs` | `0.694rem` | `12.50px` | Micro counters, mobile orbital node labels |
| `--text-xs` | `0.833rem` | `15.00px` | Header `ΜΕΝΟΥ` pill, `#BREAD` breadcrumbs, eyebrows, buttons, form labels |
| `--text-sm` | `0.833rem` | `15.00px` | Compact metadata pills, footer captions |
| `--text-base` | `1rem` | `18.00px` | Body prose (`64ch`), form controls, desktop orbital labels, `h6` |
| `--text-verse` | `clamp(1rem, 0.94rem + 0.35vw, 1.2rem)` | `18.00px → 21.60px` | Poetry stanzas (`.verse-canvas`, `54ch`) |
| `--text-lg` | `1.2rem` | `21.60px` | Lead copy, card subtitles, `h5` |
| `--text-xl` | `1.44rem` | `25.92px` | Entry card titles, `h4` |
| `--text-2xl` | `1.728rem` | `31.10px` | Section subtitles, `h3` |
| `--text-3xl` | `2.074rem` | `37.32px` | Major section headings, `h2` |
| `--text-4xl` | `2.488rem` | `44.79px` | Mobile `h1` floor |
| `--text-5xl` | `2.986rem` | `53.75px` | Standard page `h1` desktop target |
| `--text-6xl` | `3.583rem` | `64.50px` | Home Hero `h1` display (`clamp(var(--text-4xl), 5vw, var(--text-6xl))`) |

### Monochrome Glassmorphism Palette
- **Light Mode (`:root`):** `--bg: #e8e7e2`, `--fg: #141414`, `--frosted-card-bg: rgba(255, 255, 255, 0.42)`, `--frosted-card-border: rgba(255, 255, 255, 0.65)`.
- **Dark Mode (`:root[data-theme="dark"]`):** `--bg: #141414`, `--fg: #e8e7e2`, `--frosted-card-bg: rgba(28, 28, 26, 0.58)`, `--frosted-card-border: rgba(232, 231, 226, 0.22)`.
- Theme switching is handled by `src/lib/theme-transition.ts` (`setOlonTheme`, `syncThemeButtons`) and persisted in `localStorage` (`cms502-theme`) with View Transitions API circular reveal when supported.

---

## 3. Navigation Architecture

### 3.1 Sticky Top Menu Bar (`src/components/SiteHeader.astro`)
Aligned 1:1 with Figma file **`olon-502`** (`nZlRLM1AkE6YLpbFAZ28lR`), frame **`Main-Page-Rev-1`** (`104:1450`), node **`104:1451`**:
- **Home (`/`):** 3-zone grid (`1fr auto 1fr`), `min-height: 76px`, `max-width: 1440px`, `padding: 12px clamp(16px, 4.44vw, 64px)`:
  - **Left:** `38×38` rotating dotted orbital ring (`BrandOrbitRingIcon.astro`) + `19×19` `Φ` mark (`BrandPhiMark.astro`). No `#BREAD` elements on Home.
  - **Center:** Two frosted `44px`-high `40px`-radius icon-only pills (`gap: 16px`): Search magnifying glass (`/search`) and Contact envelope (`/about#contact`).
  - **Right:** Frosted `ΜΕΝΟΥ` / `MENU` pill (`#orbital-menu-trigger`) with exact Figma `Group 55` vector glyph (`MenuHexagramIcon.astro`, `17.27×23.935`).
- **All Non-Home Subpages (`#BREAD`):** Preserves the exact Figma header bar and appends a **Back** pill (`[data-nav-back]`, using `history.back()` on same-origin referrers with static parent fallback) and a bilingual `<nav aria-label="Breadcrumb">` trail next to the left `Φ` emblem.
- **Scroll Auto-Hide (`> 150vh`):** Automatically hides (`.is-scroll-hidden`) when scrolling downward past `window.innerHeight * 1.5`, and immediately reveals on scroll-up, `<= 150vh`, keyboard `focusin`, or when `#orbital-menu-overlay` is open.

### 3.2 Orbital Menu Overlay (`src/components/OrbitalMenuModal.astro`)
- Native `<dialog id="orbital-menu-overlay">` with full focus trap, `Escape` dismissal, `Cmd/Ctrl + K` shortcut, and trigger focus restoration.
- **5 Symmetric Orbital Nodes (`72°` pentagon):** `Home`, `Poems`, `Publications`, `Other Arts`, `About Me` (`7.75rem` desktop / `4.85rem` mobile). Zero dropdown submenus (`aria-haspopup="menu"` count = `0`).
- **Top-Right Overlapping Close Orb (`#radial-close`):** Icon-only `✕` circle sized proportionally at `3.4rem` desktop (`1.02rem` icon) and `2.32rem` mobile (`0.75rem` icon), overlapping the outer dotted halo cleanly.
- **Center `Φ` Hub:** Houses the `Φ` emblem, live hover/focus index readout, and two icon-only circular triggers directly below `Φ` for **Search** (`/search`) and **Contact** (`/about#contact`).
- **Utility Dock:** Paired **`EL | EN`** language switcher and **`Light | Dark`** theme toggle beneath the orbit.

### 3.3 Reusable 3-Size Button System (`src/components/ui/PillButton.astro`)
Every button, filter chip and anchor pill shares one **75% neumorphic / 25% glassmorphic** material in three sizes (`.btn--sm` 36px, `.btn--md` 44px, `.btn--lg` 52px), defined by `--btn-*` tokens in `src/styles/tokens.css` and applied in `src/styles/global.css`. The full state matrix (rest, hover, pressed/selected, ready CTA, focus ring, frozen, `aria-busy`), measured WCAG contrast and the inverted-surface exceptions (footer, Home `.state`) are specified in [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md). `PillButton` accepts `size` (`sm|md|lg`) and `variant` (`hybrid|glass|solid`) and emits the same `.btn` classes used in raw markup.

---

## 4. Core Interactive Experiences & Pages

| Route | Component / Page | Key Interaction & Layout Details |
| :--- | :--- | :--- |
| `/` | `src/pages/index.astro` + `src/components/OrbitalCanvasBackdrop.astro` + `src/components/CategoryGateway.astro` + `src/components/ArchiveLedgerSection.astro` | **4-Stage Above-the-Fold WOW Timeline:** (1) Orbital circles draw in → (2) 36 external particles bloom with slow orbital drift → (3) 40 `OrbitalSymbolIcon` symbols stagger in → (4) Hero typography, `.btn--lg` CTAs & scroll cues reveal (`Φ` pre-hidden at `opacity="0"` and positioned before frame 1 to prevent any top-left pre-stage flash). **Section 02 (`#gateway`, replacing deleted `id="work"`):** `OBS-02` `<olon-category-gateway>` 3-tile Orbital Triptych (`Poems` `8` → `/poems`, `Publications` `3` → `/publications`, `Other Arts` `64` → `/other-arts`) with arch/capsule silhouette (`border-radius: 999px 999px 24px 24px`), `[↗]` icons, concentric SVG backdrop, parametric container-query grid, and `IntersectionObserver`+`rAF` `--p ∈ [-1, +1]` counter-directional scroll kinematics. **Section 03 (`#systems` Origin & Rooms Matrix):** Circular upright portrait (`public/media/about/fotis-portrait.png`, `328×328`) centered inside a 3-node (`120°`) rotating orbital wheel synced to 3 collapsible panels (`The Room Ώλον (olon)` → `/about/olon`, `Origin / Philosophy` → `/about/origin-philosophy`, `About me` → `/about` from `src/data/origin-rooms.ts`) — each expanded card includes a `.btn--sm` CTA linking to its page. Expanded below-the-fold negative space (`clamp(8rem, 13.5vw, 12rem)` section rhythm). |
| `/about/[slug]` | `src/pages/about/[slug].astro` + `src/data/origin-rooms.ts` | Two dedicated static subpages (`/about/olon`, `/about/origin-philosophy`) wired with `#BREAD` breadcrumbs (`nav.about` → `/about`), `WebPage` JSON-LD, bilingual chapters, cross-room links, orbital symbol specimens on `origin-philosophy`, and sibling switcher navigation linking to the other subpage and `/about`. Legacy `/rooms/about-me` is removed and `301`-redirected to `/about` alongside `/rooms/olon` → `/about/olon` and `/rooms/origin-philosophy` → `/about/origin-philosophy` in `public/_redirects`. Only the two `/about/[slug]` subpages are indexed under `roomEntries` in `/api/search-index.json`. |
| `/privacy`, `/cookies` | `src/pages/privacy.astro`, `src/pages/cookies.astro` | Bilingual (`el`/`en`) GDPR, Greek Law 4624/2019, and ePrivacy (Law 3471/2006) legal policies (excluded from `/api/search-index.json` and sitemap) with interactive `[data-open-cookie-settings]` button and `#BREAD` breadcrumb trails. |
| `/press`, `/en/press` | `src/pages/press.astro`, `src/pages/en/press.astro` + `src/components/views/PressPageView.astro` + `src/data/press-kit.ts` | Single-locale paired Press & Curatorial Kit routes with reciprocal `hreflang` (`el`/`en`/`x-default`), Master Existence Statement, 100-word bio with copy buttons, Poetry Expo 27 / Pause Art Mag credits, monochrome stills & downloadable PNG/SVG assets, verbatim sample poems (`eterofotoi-ilioi`, `proi-on`), SoundCloud links + localized consent-gated `MusicEmbedStack`, editorial reuse & TDM notice, and explicit exclusion from `/api/search-index.json`. |
| `/about`, `/en/about` | `src/pages/about.astro`, `src/pages/en/about.astro` + `src/components/DoubleDiamondJourney.astro` + `src/components/MobileAboutOrbit.astro` + `src/components/DirectContactBlock.astro` | **Landscape Double Diamond (`◇─◇`, `viewBox="0 0 960 360"`):** 4 synchronized SVG path segments (*Origins, Method, Friction, Synthesis*) animated via `stroke-dashoffset` (`650ms`) on desktop (`>= 768px`). Below `768px`, **`OBS-01` `<olon-about-orbit>`** renders a fluid `min-height: 75dvh` stage (zero nested scroll-traps) with a Sticky Q1 band (`clamp(148px, 25dvh, 210px)`), 4 circular triggers (`44×44px` hitbox, `56px` center-to-center, `active`/`visited`/`unvisited` `data-state`), Greek-first 5-line `-webkit-line-clamp` + `Περισσότερα`/`Read more` disclosure, and opacity cross-fade (`0ms` under reduced motion). |
| `/categories` | `src/pages/categories/index.astro` | Full archive directory listing all 5 disciplines (`Poems`, `Publications`, `Music`, `Photography`, `Other Crafts`) and all 4 canonical chronological years (`y2027`..`y2017`) with live counts. |
| `/poems`, `/poems/[slug]` | `src/pages/poems/` + `src/components/VerseAudioPlayer.astro` | Complete bilingual poetry archive hydrated from `src/content/poems/*.mdx` (`status: "published"`), including 7 verbatim translated poems (`Ετερόφωτοι ήλιοι`, `Κηροζίνη`, `Νέο κοστούμι`, `Τα "πρέπει" μου - τα "δεν" σου`, `Σκυλοπνίχτες`, `Θηλιά αγάπης`, `Προϊ-ον`), strict lineation canvas, and optional audio playback. |
| `/publications`, `/publications/[slug]` | `src/pages/publications/` | Full-content publications catalog (with `ISBN`, page-count, and Essay labels removed) and cross-links to poems. |
| `/other-arts` | `src/pages/other-arts/index.astro` + `src/components/CraftCategoryTile.astro` | **3-Craft Showcase (`Ήχος`, `Εικόνα`, `Λοιπά`):** Large frosted craft tiles at **`10:16` desktop** and **`4:3` mobile** with bespoke monochrome SVG artwork (`public/media/crafts/`), followed by full-content `#music`, `#photography`, and `#loipa` catalog sections and link to the custom Photography gallery. Inside `#music`, `src/components/MusicEmbedStack.astro` renders a vertical stack of consent-gated SoundCloud embeds (section 7). |
| `/other-arts/photography`, `[slug]` | `src/pages/other-arts/photography/index.astro` + `[slug].astro` | **Custom 500px Photography Gallery (`@Sipno`):** Displays all **55** photographs + 4 archival plates with `.btn--sm` category/camera filters, live search, aspect-ratio loading skeletons (`CLS = 0`), full EXIF metadata lightbox (`<dialog id="photo-inspector-dialog">`), and deep-link detail pages. |
| `/search` | `src/pages/search.astro` + `src/components/ArchiveSearchPanel.astro` + `src/components/ArchiveLedgerSection.astro` | Instant client-side search across all indexed works (`POEM`, `PUBLICATION`, `MUSIC_WORK`, `PHOTOGRAPHY_WORK`, `OTHER_CRAFT`, `ABOUT`), separated **Tags**, **Categories**, and **Through Time** discovery sparks (no orbital symbol strip or preview stage), Greek diacritic-insensitive matching, and the inherited **`04 / Archive ledger`** (`#journal`) section below results. |

---

## 5. Static Bilingual i18n (`src/i18n/`)
- Dictionaries: `src/i18n/el.json` and `src/i18n/en.json` (strict 1:1 key parity enforced in QA).
- Engine (`src/i18n/index.ts`): Supports `[data-i18n]`, `[data-i18n-placeholder]`, `[data-i18n-aria]`, and inline `[data-lang-el]` / `[data-lang-en]` blocks; updates `<html lang>`, `document.title`, and `localStorage` (`olon-lang`) with zero external translation APIs.

---

## 6. Direct Contact UX, GDPR Consent & Media Resilience
All web forms (`ContactDispatchForm`, `NewsletterDispatchForm`), Turnstile, and CSRF cookies have been retired in favor of `src/components/DirectContactBlock.astro` (accessible `mailto:fotispastrakis@gmail.com` link + progressive-enhancement copy button with `aria-live="polite"` + optional `/rss.xml` hint on `/`).
- **Discreet GDPR Cookie Capsule (`src/components/GdprCookieNotice.astro` + `src/lib/cookie-consent.ts`):** Floating bottom capsule strictly capped `<= 5%` of viewport area (`38px` height) with frosted monochrome glassmorphism, equal-prominence **Necessary** / **Accept** controls, granular `<dialog id="gdpr-preferences-dialog">` preferences (optional SoundCloud & 500px media only), and 1-click footer withdrawal (`SiteFooter.astro`).
- **Image Resilience (`B-B3`):** `photography/` swaps repeatedly failing 500px URLs to `plate-fallback.svg` (`CLS = 0`). See [SECURITY_GDPR.md](./SECURITY_GDPR.md) and [CONTACT_FORM_SETUP.md](./CONTACT_FORM_SETUP.md).

---

## 7. External Media: `/other-arts#music` SoundCloud Stack

- **Data:** `src/data/music-embeds.ts` exports a typed `MUSIC_EMBEDS` array (id, bilingual title, artist and collection links, verbatim `playerSrc`, `height`). Adding an embed means appending one object; the template and CSS are unchanged.
- **Component:** `MusicEmbedStack.astro` renders a single-column stack (`flex-direction: column`, `gap: var(--space-5)`, max width `--container-max`) placed at the top of the `#music` section, above the chamber-work cards. Each stage reserves `min-height` equal to the embed height, so loading causes no layout shift.
- **Consent gate:** before `hasExternalConsent()` the page ships only a facade (eyebrow, artist · collection, notice, **Enable external media**, **Open on SoundCloud**) and a themed `<figcaption>` with attribution links. Consent (facade button, cookie dialog, or a stored decision) injects `<iframe loading="lazy" allow="autoplay; encrypted-media" title="…">` without a reload. See [SECURITY_GDPR.md](./SECURITY_GDPR.md).
- **CSP:** only `frame-src https://w.soundcloud.com` is required.

---

## 8. Astro 5 Content Collections & SEO Structured Data (`src/content/` & `src/content.config.ts`)

- **Collections (`src/content.config.ts` & `src/lib/wlon-mdx.ts`):** `src/content/{about,poems,publications}/*.mdx` stores validated bilingual entries ingested from `"Wlon-Content — Ingestion-Ready"` (`npm run wlon:fetch` / `npm run wlon:ingest`) and locked by SHA-256 hashes in `content-manifest.lock.json`. Google Drive remains the authoring source; exports are staged locally, and published content is proposed through a reviewed pull request.
- **Permanent Author & Draft Gating:** Zod enforces `authorEl: "Φώτιος Παστράκης"` and `authorEn: "Fotios Pastrakis"` across every entry. `npm run wlon:ingest` emits only `published` entries, even with `--all`, and blocks a tracked published entry from silently changing to `unpublished`. `src/data/catalog.ts` and `src/data/about-double-diamond.ts` hydrate via Vite `import.meta.glob(..., { query: '?raw', eager: true })` and filter `status === 'published'`, excluding unpublished works from static routes, `/api/search-index.json`, RSS, and sitemaps. The existing `choris-titlo.mdx` is a legacy unpublished file still tracked in Git; removal from the current tree or repository history is intentionally not part of routine ingestion.
- **SEO & Schema.org JSON-LD (`18` blocks):** `BaseLayout.astro` emits `.html`-stripped canonical URLs, `<meta name="author">`, `<meta name="tdm-reservation" content="1">`, optional `<meta name="keywords">`, OpenGraph (`el_GR` / `en_US`), and `summary_large_image` Twitter cards backed by build-time Satori + `@resvg/resvg-js` `1200×630` monochrome PNGs (`src/pages/og/[...slug].png.ts`, `src/lib/og-cards.ts`, `src/lib/og-render.ts` using bundled static `GFS Neohellenic` `.woff` subsets under `src/assets/og-fonts/`, `loadSystemFonts: false`, and NFC normalization), paired with `WebSite` (`/`), `WebPage` (`/about/[slug]`, `/press`, `/en/press`), `ProfilePage` + `Person` (`/about`, `/en/about`), `CreativeWork` (`/poems/[slug]`), and `Article` (`/publications/[slug]`) JSON-LD attributed to `Fotios Pastrakis` (`Φώτιος Παστράκης`). Legacy `/posts` and `/posts/:slug` routes are removed from build output and permanently `301`-redirected to `/publications` and `/publications/:slug` in `public/_redirects`.
