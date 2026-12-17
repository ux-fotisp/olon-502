# Frontend Architecture & Interaction Design (`ΩΛΟΝ 502`)

This document is the complete technical reference for the **ΩΛΟΝ 502** frontend built with **Astro 5**, self-hosted **`GFS Neohellenic`** typography, monochrome glassmorphism tokens, static bilingual JSON i18n (`EL` / `EN`), and Figma-aligned interaction design.

---

## 1. Tech Stack & Rendering Model

| Layer | Implementation | Notes |
| :--- | :--- | :--- |
| **Framework** | Astro `5.x` (`output: 'static'` + `@astrojs/netlify`) | `89` pre-rendered static HTML pages; only `/preview` and API/Netlify Functions run on demand |
| **View Transitions** | `<ClientRouter />` (`astro:transitions`) | Smooth client-side navigation with lifecycle re-binding on `astro:page-load` and zero-FOUC theme/locale sync on `astro:after-swap` |
| **Typography** | Self-hosted `@fontsource/gfs-neohellenic` (`400`, `400i`, `700`, `700i`) | Pre-bundled Greek + Latin WOFF2 subsets (`235.5 KB` total); zero runtime external font requests |
| **Styling System** | Native scoped Astro `<style>` + CSS Custom Properties (`src/styles/tokens.css`, `src/styles/global.css`) | Strict `1.200` Minor-Third modular scale anchored to `18px` root `rem`; Light (`#E8E7E2`) & Dark (`#141414`) monochrome palettes |
| **Client Search** | Unified static `/api/search-index.json` + Pagefind WASM (`dist/pagefind/`) | Greek diacritic-insensitive NFD normalization (`normalize('NFD').replace(/[\u0300-\u036f]/g, '')`) + bilingual `EL`/`EN` matching |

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

### 3.1 Sticky Top Menu Bar (`src/components/Header.astro`)
Aligned 1:1 with Figma file **`olon-502`** (`nZlRLM1AkE6YLpbFAZ28lR`), frame **`Main-Page-Rev-1`** (`104:1450`), node **`104:1451`**:
- **Home (`/`):** 3-zone grid (`1fr auto 1fr`), `min-height: 76px`, `max-width: 1440px`, `padding: 12px clamp(16px, 4.44vw, 64px)`:
  - **Left:** `38×38` rotating dotted orbital ring (`FigmaOrbitRing.astro`) + `19×19` `Φ` mark (`PhiLogo.astro`). No `#BREAD` elements on Home.
  - **Center:** Two frosted `44px`-high `40px`-radius icon-only pills (`gap: 16px`): Search magnifying glass (`/search`) and Contact envelope (`/about#contact`).
  - **Right:** Frosted `ΜΕΝΟΥ` / `MENU` pill (`#orbital-menu-trigger`) with exact Figma `Group 55` vector glyph (`FigmaMenuGlyph.astro`, `17.27×23.935`).
- **All Non-Home Subpages (`#BREAD`):** Preserves the exact Figma header bar and appends a **Back** pill (`[data-nav-back]`, using `history.back()` on same-origin referrers with static parent fallback) and a bilingual `<nav aria-label="Breadcrumb">` trail next to the left `Φ` emblem.
- **Scroll Auto-Hide (`> 150vh`):** Automatically hides (`.is-scroll-hidden`) when scrolling downward past `window.innerHeight * 1.5`, and immediately reveals on scroll-up, `<= 150vh`, keyboard `focusin`, or when `#orbital-menu-overlay` is open.

### 3.2 Orbital Menu Overlay (`src/components/RadialMenuDialog.astro`)
- Native `<dialog id="orbital-menu-overlay">` with full focus trap, `Escape` dismissal, `Cmd/Ctrl + K` shortcut, and trigger focus restoration.
- **5 Symmetric Orbital Nodes (`72°` pentagon):** `Home`, `Poems`, `Publications`, `Other Arts`, `About Me` (`7.75rem` desktop / `4.85rem` mobile). Zero dropdown submenus (`aria-haspopup="menu"` count = `0`).
- **Top-Right Overlapping Close Orb (`#radial-close`):** Icon-only `✕` circle sized proportionally at `3.4rem` desktop (`1.02rem` icon) and `2.32rem` mobile (`0.75rem` icon), overlapping the outer dotted halo cleanly.
- **Center `Φ` Hub:** Houses the `Φ` emblem, live hover/focus index readout, and two icon-only circular triggers directly below `Φ` for **Search** (`/search`) and **Contact** (`/about#contact`).
- **Utility Dock:** Paired **`EL | EN`** language switcher and **`Light | Dark`** theme toggle beneath the orbit.

---

## 4. Core Interactive Experiences & Pages

| Route | Component / Page | Key Interaction & Layout Details |
| :--- | :--- | :--- |
| `/` | `src/pages/index.astro` + `src/components/OrbitalBackdrop.astro` | **4-Stage Above-the-Fold WOW Timeline:** (1) Orbital circles draw in → (2) 36 external particles bloom with slow orbital drift → (3) 40 bespoke symbols stagger in → (4) Hero typography, CTAs & scroll cues reveal. Bypassed cleanly under `prefers-reduced-motion: reduce`. |
| `/about` | `src/pages/about.astro` + `src/components/DoubleDiamondAbout.astro` + `src/components/HardenedContactForm.astro` | **Landscape Double Diamond (`◇─◇`, `viewBox="0 0 960 360"`):** 4 synchronized SVG path segments (*Origins, Method, Friction, Synthesis*) animated via `stroke-dashoffset` (`650ms`) paired with a frosted glass horizontal reading track (`ArrowLeft`/`ArrowRight`, node clicks, vertical stack `< 768px`), followed by the `#contact` hardened form. |
| `/poems`, `/poems/[slug]` | `src/pages/poems/` | Complete bilingual poetry archive including 7 verbatim translated poems (`Ετερόφωτοι ήλιοι`, `Kηροζίνη \| 2018`, `Νέο κοστούμι`, `Tα "πρέπει" μου - τα "δεν" σου`, `Σκυλοπνίχτες`, `Θηλιά αγάπης`, `Προϊ-ον`), strict lineation canvas, and optional audio playback. |
| `/publications`, `/publications/[slug]` | `src/pages/publications/` | Full-content publications & editions catalog with cross-links to poems and essays. |
| `/other-arts` | `src/pages/other-arts/index.astro` | Full-content landing page rendering complete Music + Photography sections with `#music` / `#photography` monochrome glass anchor pills and direct link to the custom Photography gallery. |
| `/other-arts/photography`, `[slug]` | `src/pages/other-arts/photography/index.astro` + `[slug].astro` | **Custom 500px Photography Gallery (`@Sipno`):** Displays all **55** photographs + 4 archival plates with category/camera filters, live search, aspect-ratio loading skeletons (`CLS = 0`), full EXIF metadata lightbox (`<dialog id="photo-inspector-dialog">`), and deep-link detail pages. |
| `/search` | `src/pages/search.astro` + `src/components/OrbitalSearchExperience.astro` | Instant client-side search across all `73` indexed works (`POEM`, `PUBLICATION`, `MUSIC_WORK`, `PHOTOGRAPHY_WORK`, `ABOUT`), object-type filter chips, and Greek diacritic-insensitive matching. |

---

## 5. Static Bilingual i18n (`src/i18n/`)
- Dictionaries: `src/i18n/el.json` and `src/i18n/en.json` (**165 keys** each, strict 1:1 key parity enforced in QA).
- Engine (`src/i18n/index.ts`): Supports `[data-i18n]`, `[data-i18n-placeholder]`, `[data-i18n-aria]`, and inline `[data-lang-el]` / `[data-lang-en]` blocks; updates `<html lang>`, `document.title`, and `localStorage` (`olon-lang`) with zero external translation APIs.

---

## 6. Forms Frozen → Unfrozen UX
Both `src/components/HardenedContactForm.astro` and `src/components/ReaderSubscribeForm.astro` enforce clear submit readiness:
- **Frozen State (`disabled`, dashed border, muted opacity):** Displayed until all mandatory fields pass client-side validation and email passes strict RFC syntax verification, with live hint copy explaining what remains.
- **Unfrozen State (`enabled`, solid monochrome inversion):** Unlocks immediately upon valid input and transitions cleanly through `idle` → `submitting` → `success` / `error` states with localized bilingual feedback.
