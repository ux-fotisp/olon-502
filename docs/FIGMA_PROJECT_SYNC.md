# Figma Project Connection & Token Synchronization (`ΩΛΟΝ 502`)

This document tracks the live Figma workspace connection and maps the codebase CSS custom properties and navigation bar 1:1 with Figma file **`olon-502`**, frame **`Main-Page-Rev-1`**.

## 1. Verified Figma Workspace & Target Frame
- **Connected Account:** `Fotios Pastrakis` (`fotispastrakis@gmail.com`) via Figma MCP
- **Figma File:** `olon-502` (`fileKey: nZlRLM1AkE6YLpbFAZ28lR`)
- **Target Frame:** `Main-Page-Rev-1` (`nodeId: 104:1450`, `1280px` desktop frame)
- **Header Node:** `Header - Sticky Top Orbital Nav` (`nodeId: 104:1451`)
- **Active Full-Seat Plan:** `Flaf` (`team::1066063227671930582`, tier: `starter`, role: `admin`)

---

## 2. Menu Bar Alignment (`104:1451` Expected vs. Implemented)

| Region / Property | Figma `Main-Page-Rev-1` (`104:1451`) | Implemented (`src/components/SiteHeader.astro`) |
| :--- | :--- | :--- |
| **Header Surface** | Sticky top, `blur(12px)`, `#e8e7e2cc`, `1px solid #b8b7b1` bottom border | Matches 1:1 in Light mode + dark-mode inversion (`rgba(20,20,20,0.82)`) |
| **Container** | `max-width: 1440px`, `min-height: 76px`, `padding: 12px 64px` | `max-width: 1440px`, `min-height: 76px`, `padding: 12px clamp(16px, 4.44vw, 64px)` |
| **Left Zone (Home)** | `38×38` orbital dotted ring (`104:1457`) + `19×19` `Φ` (`104:1455`) | `BrandOrbitRingIcon` (`38×38`) + `BrandPhiMark` (`19×19`) linking to `/` |
| **Left Zone (Subpages `#BREAD`)** | Same base header + `#BREAD` directive | `38×38` Orbital `Φ` emblem + Back pill (`[data-nav-back]`) + bilingual `<nav aria-label="Breadcrumb">` |
| **Center Zone (`111:1296`)** | Two frosted `44px`-high `40px`-radius pills (`16px` gap): `[search symbol]` & `[contact symbol]` | Two frosted `44px`-high `40px`-radius icon-only pills (`16px` gap): Search magnifying glass (`/search`) & Contact envelope (`/about#contact`) |
| **Right Zone (`111:1289`)** | `126×44` frosted `40px`-radius pill: `Group 55` glyph (`17.27×23.935`) + `ΜΕΝΟΥ` (`GFS Neohellenic` Bold, uppercase, `0.1em` tracking) | Exact `MenuHexagramIcon` (`17.27×23.935`) + bilingual `Μενού` / `Menu` trigger opening `#orbital-menu-overlay` (styled via global `PillButton` `.btn--sm`/`.btn--md`/`.btn--lg` tokens) |
| **Scroll Behavior** | Sticky top | Auto-hides on scroll-down past `> 150vh`; reveals on scroll-up, `<= 150vh`, `focusin`, or overlay open |

---

## 3. Typographic Scale — `1.200` Minor Third (`18px` Root Base)

| Token (`src/styles/tokens.css`) | Formula / `rem` (`18px` base) | Rendered (`px`) | Visual Hierarchy Role |
| :--- | :--- | :--- | :--- |
| `--text-2xs` | `18 / 1.2^2` (`0.694rem`) | `12.50px` | Micro counters, mobile orbital node labels |
| `--text-xs` | `18 / 1.2^1` (`0.833rem`) | `15.00px` | Header `ΜΕΝΟΥ` pill, breadcrumbs, eyebrows, `.btn`, form labels |
| `--text-sm` | `0.833rem` | `15.00px` | Compact UI pills, secondary metadata, footer captions |
| `--text-base` | `1rem` | `18.00px` | Body prose, form inputs, desktop orbital node labels, `h6` |
| `--text-verse` | `clamp(1rem, 0.94rem + 0.35vw, 1.2rem)` | `18.00px → 21.60px` | Poetry stanzas (`.verse-canvas`) |
| `--text-lg` | `18 × 1.2^1` (`1.2rem`) | `21.60px` | Lead statements, card subtitles, `h5` |
| `--text-xl` | `18 × 1.2^2` (`1.44rem`) | `25.92px` | Work/entry card titles, `h4` |
| `--text-2xl` | `18 × 1.2^3` (`1.728rem`) | `31.10px` | Section subtitles, `h3` |
| `--text-3xl` | `18 × 1.2^4` (`2.074rem`) | `37.32px` | Major section headings, `h2` |
| `--text-4xl` | `18 × 1.2^5` (`2.488rem`) | `44.79px` | Page `h1` mobile floor |
| `--text-5xl` | `18 × 1.2^6` (`2.986rem`) | `53.75px` | Page `h1` desktop target |
| `--text-6xl` | `18 × 1.2^7` (`3.583rem`) | `64.50px` | Orbital Hero `h1` display (`clamp(var(--text-4xl), 5vw, var(--text-6xl))`) |

---

## 4. Core Monochrome & Frosted Glass Tokens

| Variable | Light Mode (`:root`) | Dark Mode (`[data-theme="dark"]`) |
| :--- | :--- | :--- |
| `--bg` | `#e8e7e2` | `#141414` |
| `--fg` | `#141414` | `#e8e7e2` |
| `--line` | `color-mix(in srgb, var(--fg) 18%, transparent)` | `color-mix(in srgb, var(--fg) 18%, transparent)` |
| `--frosted-card-bg` | `rgba(255, 255, 255, 0.42)` | `rgba(28, 28, 26, 0.58)` |
| `--frosted-card-border` | `rgba(255, 255, 255, 0.65)` | `rgba(232, 231, 226, 0.22)` |
