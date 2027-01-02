# Design System (`ΩΛΟΝ 502`)

## Temporal Status Board (Past / Present / Future)

> **Scope:** `Design System & Visual Tokens` | **Last Harmonized:** `2027-01-01` | **Master Board:** `docs/PROJECT_ROADMAP.md`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - External runtime font fetches replaced by self-hosted `GFS Neohellenic` WOFF2 | - Monochrome orbital tokens (`tokens.css`), `1.200` Minor Third scale (`18px` root), 75/25 neumorphic/glassmorphic button material | - `Icon.astro` SVG migration, `OBS-01` Mobile About Orbit & `OBS-02` Category Gateway |

Single reference for the visual language: monochrome orbital palette, typography, spacing, the **75% neumorphism / 25% glassmorphism** button material, frosted surfaces, and the Figma mapping (`olon-502`). Route/component structure lives in [FRONTEND_ARCHITECTURE.md](./FRONTEND_ARCHITECTURE.md); security and consent behavior in [SECURITY_GDPR.md](./SECURITY_GDPR.md).

All tokens are defined in `src/styles/tokens.css` and consumed through `src/styles/global.css`. Theme switches via `<html data-theme="light|dark">`, applied before first paint by an inline script in `BaseLayout.astro` and persisted in `localStorage` (`cms502-theme`).

---

## 1. Core Palette

| Token | Light (`:root`) | Dark (`[data-theme="dark"]`) | Role |
| :--- | :--- | :--- | :--- |
| `--bg` | `#e8e7e2` | `#141414` | Page canvas |
| `--fg` | `#141414` | `#e8e7e2` | Ink / strokes |
| `--line` | `color-mix(fg 18%)` | `color-mix(fg 18%)` | Hairlines |
| `--ink-secondary` / `--ink-muted` | `fg 88%` / `fg 74%` mixed into `bg` | `fg 88%` / `fg 78%` mixed into `bg` | Secondary and muted copy |
| `--accent-primary` | `#8c462d` | `#d89276` | Rare emphasis (errors, hover links) |
| `--glass-bg` / `--glass-border` / `--glass-blur` | `bg 78%` / `fg 18%` / `blur(16px)` | `bg 76%` / `fg 20%` / `blur(16px)` | Reading surfaces |
| `--frosted-card-bg` / `--frosted-card-border` / `--frosted-blur` | `rgba(255,255,255,.42)` / `rgba(255,255,255,.65)` / `blur(20px)` | `rgba(28,28,26,.58)` / `rgba(232,231,226,.22)` / `blur(20px)` | Cards, dialogs, Double Diamond viewport |

Category accents (`[data-accent="neutral|terracotta|sage|slate|ink"]`) are mirrored from the WordPress plugin and only tint category pills (`--cat-*`).

## 2. Typography (`1.200` Minor Third, `18px` root)

- **Family:** self-hosted `GFS Neohellenic` (`400`, `400i`, `700`, `700i`, Greek + Latin subsets) exposed as `--font-primary` (aliased to display/sans/mono/serif). No runtime font requests.
- **Root:** `html { font-size: 18px }`; all sizes are `rem`.

| Token | `rem` | px | Use |
| :--- | :--- | :--- | :--- |
| `--text-2xs` | `0.694` | 12.5 | `.btn--sm`, micro labels |
| `--text-xs` / `--text-sm` | `0.833` | 15 | `.btn--md`, eyebrows, captions |
| `--text-base` | `1` | 18 | Body |
| `--text-verse` | `clamp(1, .94 + .35vw, 1.2)` | 18–21.6 | Poetry |
| `--text-lg` … `--text-6xl` | `1.2, 1.44, 1.728, 2.074, 2.488, 2.986, 3.583` | 21.6 … 64.5 | `h5` … hero `h1` |

Measures: `--measure-prose: 64ch`, `--measure-verse: 54ch`, `--container-max: 58rem`, `--container-wide: 1440px`.

## 3. Spacing, Radii & Motion

- Spacing: `--space-1 … --space-9` = `0.35, 0.65, 1, 1.4, 2.1, 3, 4.25, 6, 8.25` rem. Home below-the-fold sections use `padding-block: clamp(8rem, 13.5vw, 12rem)`; `#hero` is unchanged.
- Radii: `--radius-sm/md/lg/pill` = `4px / 10px / 16px / 999px`; card/button radii `--radius-card-sm/md/lg/xl` = `14px / 22px / 28px / 32px` and `--radius-btn` = `40px`.
- Easing: `--e: cubic-bezier(.4, 0, .2, 1)`; hero intro uses a 4-stage timeline (circles → particles → symbols → content) and is skipped under `prefers-reduced-motion`.

---

## 4. Button Material: 75% Neumorphism / 25% Glassmorphism

Every interactive button shares one hybrid material, defined by `--btn-*` tokens (Light and Dark variants) and applied in `global.css` to `.btn`, `.figma-pill` and `.glass-anchor-pill`.

- **75% neumorphic:** the surface sits close to the canvas (Dark uses an elevated `#22221F` so opposing shadows stay visible) and carries dual opposing shadows (light top-left, dark bottom-right). Depth scales with size.
- **25% glass:** the surface is ~80% opaque (`color-mix`/`rgba`), `backdrop-filter: blur(6px) saturate(110%)`, a `1px` specular rim and an inset top highlight. A solid fallback applies where `backdrop-filter` is unsupported.

### Sizes (shared geometry: `40px` radius, `GFS Neohellenic` `700`, uppercase, `0.1em` tracking)

| Class | Min height | Font | Shadow token | Typical use |
| :--- | :--- | :--- | :--- | :--- |
| `.btn--sm` | `2rem` (36px) | `--text-2xs` | `--btn-shadow-sm` | Filter chips, facet pills, card actions, dialog controls |
| `.btn--md` (default) | `2.444rem` (44px, equals the header pill) | `--text-xs` | `--btn-shadow-md` | Section links, header pills |
| `.btn--lg` | `2.889rem` (52px) | `--text-sm` | `--btn-shadow-lg` | Primary CTAs, form submit |

At `<= 620px` buttons wrap (`white-space: normal`) and use `2.222rem` / `2.667rem` minimums so long labels never overflow.

### State matrix

| State | Selector(s) | Treatment |
| :--- | :--- | :--- |
| Rest | `.btn` | Raised dual shadows, tinted translucent surface, `1px` border |
| Hover | `@media (hover: hover)` | `translateY(-1px)`, brighter highlight, stronger border |
| Pressed / selected | `:active`, `[aria-pressed="true"]`, `[aria-selected="true"]`, `[aria-expanded="true"]`, `.is-selected`, `.is-active`, `.is-current` | Concave inset shadows, `translateY(1px)`, high-contrast ink |
| Primary / ready | `.btn--solid`, `.btn.solid`, `.btn[data-ready="true"]` | Inverted CTA extrusion (`--btn-cta-*`) |
| Focus | `:focus-visible` | `2px solid var(--btn-focus-ring)`, offset `3px` (outside the shadows) |
| Disabled / frozen | `:disabled`, `[aria-disabled="true"]`, `button[data-ready="false"]:disabled` | Flat, `1.5px dashed` border, muted but AA-legible ink, `opacity: 1` |
| Loading | `[aria-busy="true"]` | Inset neutral surface, `cursor: wait` |

Accessibility fallbacks: `prefers-reduced-motion` removes transitions/transforms; `prefers-reduced-transparency` drops blur for a solid surface; `forced-colors: active` uses `ButtonFace`/`ButtonText` with a plain border.

### Measured contrast (composited over the canvas)

| Pair | Light | Dark |
| :--- | :--- | :--- |
| Rest text on surface | 15.15:1 | 14.34:1 |
| Pressed text on pressed surface | 13.48:1 | 19.18:1 |
| CTA text on CTA body | 15.25:1 | 14.88:1 |
| Disabled text on disabled surface | 6.42:1 | 7.13:1 |
| Rest border vs canvas (UI, needs ≥ 3:1) | 3.29:1 | 4.78:1 |
| Disabled border vs canvas | 3.29:1 | 4.52:1 |

Calculated with the WCAG relative-luminance formula from the token values; all text pairs exceed 4.5:1 and all boundaries exceed 3:1.

### Inverted surfaces

Three regions keep a fixed or inverted background, so they redefine `--btn-*` locally:
- `.orbital-footer` is always `#141414`; it uses the Dark token set in both themes.
- Home `.state` is `var(--fg)`; it uses the Dark set in Light mode and the Light set in Dark mode.
- Home Section 03 active matrix card (`.row.on`) is `#282828` in Light mode and `#e8e7e2` in Dark mode; it scopes the matching opposing `--btn-*` set so its `.row-cta` button stays WCAG AA compliant (`.row.on a:not(.btn)` prevents overriding button ink).
Contrast on these surfaces: 14.19:1 text and 4.78:1 border (footer), 15.29:1 text and 3.29:1 border (`.state` in Dark).

### Exclusions

Invisible hit targets (SVG `.dd-hit-node`), full-bleed card links, accordion row headers (`.row button`), the hero dial and inline text links are not pill buttons and keep their own styling.

---

## 5. Orbital & Surface Grammar

- **Orbital menu (HARD LOCK — Circular on Desktop & Mobile):** 5 nodes on a `72°` pentagon (`7.75rem` desktop; `min(74vw, 286px)` circle with `4.85rem` nodes at `<= 560px` — never collapsed into a rectangular card or stacked list at any breakpoint), centered `Φ` hub with Search and Contact circles beneath it (`2.85rem` desktop / `2.15rem` mobile), top-right close orb (`3.4rem` desktop / `2.32rem` mobile), and a recessed `EL | EN` / `Light | Dark` track whose active option is a raised pill. Nodes, close orb and hub icons use the same `--btn-*` tokens (symmetric circular shadows).
- **Brand symbols:** `ORBITAL_SYMBOLS` (`src/data/orbital-symbols.ts`) feed the hero rings, search results and form meter; icons render through `OrbitalSymbolIcon`.
- **Frosted cards** (`--frosted-*`) back reading surfaces (publications, contact card, Double Diamond viewport). The Double Diamond draws its four segments with `stroke-dashoffset` over dotted hairline guides: active segments at full opacity, completed segments at `40%`.
- **Craft tiles:** `/other-arts` tiles are `10:16` on desktop and `4:3` on mobile with monochrome SVG backdrops from `public/media/crafts/`.
- **Portrait treatment:** `/media/about/fotis-portrait.png` applies `filter: grayscale(0.7) contrast(1.1);` wherever rendered (both scoped inside `.wheel-portrait img` in `src/pages/index.astro` and globally via `img[src="/media/about/fotis-portrait.png"]` in `src/styles/global.css`).
- **Embeds:** external media (SoundCloud) sit in a `--btn-*` framed stage with a consent facade; see FRONTEND_ARCHITECTURE.

## 6. Figma Mapping (`olon-502`, frame `Main-Page-Rev-1`)

- **File:** `olon-502` (`nZlRLM1AkE6YLpbFAZ28lR`); frame `Main-Page-Rev-1` (`104:1450`); header node `104:1451`.
- Header: sticky, `max-width: 1440px`, `min-height: 76px`, `padding: 12px clamp(16px, 4.44vw, 64px)`, three-zone grid (`1fr auto 1fr`).

| Zone | Figma | Implementation (`SiteHeader.astro`) |
| :--- | :--- | :--- |
| Left (home) | `38×38` orbital ring (`104:1457`) + `19×19` `Φ` (`104:1455`) | `BrandOrbitRingIcon` + `BrandPhiMark` linking to `/` |
| Left (subpages) | Same base + `#BREAD` | Back pill (`[data-nav-back]`) + bilingual breadcrumb `<nav aria-label="Breadcrumb">` |
| Center (`111:1296`) | Two `44px`-high, `40px`-radius icon pills, `16px` gap | Search (`/search`) and Contact (`/about#contact`) pills (`68px` wide, `52px`/`44px` on small screens) |
| Right (`111:1289`) | `126×44` pill with `Group 55` glyph (`17.27×23.935`) + `ΜΕΝΟΥ` | `MenuHexagramIcon` + localized Menu label opening `#orbital-menu-overlay` |
| Scroll | Sticky | Hides after scrolling down past `150vh`; reappears on scroll-up, focus, or when the menu is open |

---

## 7. Interaction Design & Circular Motion Guidelines (HARD LOCK)

Enforced unconditionally by `.agent/rules/interaction-motion-lock.md` (`trigger: always_on`), summarized in `AGENTS.md`, and templated in `.agent/skills/astrolabe-motion-blueprints/SKILL.md`.

### 7.1 Spatial Grammar: Monochrome Astrolabe
- **Dotted compass guides:** `fill: none`, `stroke: var(--fg)`, `stroke-linecap: round`, sub-pixel dasharrays (`0.1 5` on local dials/wheels; `0.1 20.3` and `0.1 27.4` on the `2687×2687` celestial rings). Never replace engraved dotted ticks with heavy solid borders.
- **Harmonic polygon divisions around a still central anchor:**
  - **`9°` (40 symbols):** master celestial ring (`OrbitalCanvasBackdrop.astro`) with antipodal resonance (`i` at `1.55×`, opposite twin `(i + 20) % 40` at `1.25×`, non-active dimmed to `0.28`).
  - **`60°` (6 satellites):** query-loop work dials (`#work` in `HomePageView.astro`) orbiting a `31%` core glyph.
  - **`72°` (5 pentagon nodes):** global orbital navigation overlay (`OrbitalMenuModal.astro`) — **hard-locked circular on both desktop and mobile** (`min(74vw, 286px)`, `4.85rem` nodes, `2.32rem` close orb, `2.15rem` hub icons at `<= 560px`; zero list/card collapse at any breakpoint).
  - **`90°` (4 cardinal arcs):** outer compass markers at `0°`, `90°`, `180°`, `270°`.
  - **`120°` (3 matrix nodes):** Section `03` wheel orbiting the stationary upright portrait (`filter: grayscale(0.7) contrast(1.1)`).

### 7.2 Two-Curve Easing & Proportional Timing Hierarchy
Zero bounce, elastic, or overshoot curves anywhere in the system:
- **Tactile & rotational (`--e`):** `cubic-bezier(0.4, 0, 0.2, 1)`.
- **Calm arrival (`--ease-calm`):** `cubic-bezier(0.22, 1, 0.36, 1)`.

| Tier | Duration | Applied To |
| :--- | :--- | :--- |
| **Micro-tactile** | `160ms–240ms` | Pill hover lift (`-1px`) and active press (`+1px`) |
| **Surface & theme polarity** | `350ms–460ms` | Monochrome `--bg` ↔ `--fg` inversion (`450ms`), radial `clipPath` theme wave (`460ms`) |
| **Glyph & path articulation** | `450ms–800ms` | Medallion `+90°` (`450ms–500ms`), arrow `+45°`, Double Diamond `stroke-dashoffset` (`650ms`), dial core glyph `+45°` (`800ms`) |
| **Orbital macro-rotation** | `900ms–1200ms` | 3-node portrait wheel step (`900ms`), 6-satellite dial sweep (`-90° → +30°`, `1200ms`) |

### 7.3 Differential Parallax, Upright Gimbal & Shortest-Arc Rules
- **Counter-rotating concentric layers:** symbol ring `+1.0×` (`1.5°/s` ambient + `0.04°/px` scroll scrub + drag inertia `exp(-dt * 2.2)`), dotted rings `-0.5×`, cardinal arcs `+0.25×` scroll scrub, golden-angle (`137.508°`) outer particles `-0.55°/s`.
- **Scroll-driven ring bifurcation:** Hermite smoothstep `s(x) = x^2(3 - 2x)` splits Ring A and Ring B into mirrored left/right counter-rotating arcs (`0.15–0.24` opacity) behind reading columns.
- **Shortest-arc docking & upright gimbal:** discrete wheels take the shortest modular step (`d ∈ {-1, 0, +1}` on 3 nodes, aligning active node to `+90deg`) while each `.node` counter-rotates `-turn - 90deg` over the exact same `0.9s var(--e)` so glyphs always stay upright.
- **Three-layer dial hover harmonics:** `:hover` / `:focus-within` inverts disc polarity while rotating ring `+60°`, core glyph `+45°` (`0.8s`), and blooming 6 satellites `-90° → +30°` (`1.2s`).

### 7.4 Four-Stage Entrance Choreography ("Geometry Before Content")
On initial Home arrival (`scrollY <= 120`, guarded by `[data-positioned="true"]`):
1. **Compass rings (`20ms–200ms`):** inner, mid-hairline, outer circles scale `0.76 → 1`.
2. **Celestial field (`460ms`):** 36 outer particles + 4 cardinal arcs scale `0.90 → 1`.
3. **Symbol perimeter (`960ms + i × 14ms`):** 40 symbols stagger in `scale(0.22 → 1)`.
4. **Brand mark & typography (`1540ms–1980ms`):** `Φ` watermark (with gentle `12s` sine breathing `0.10..0.22`) fades in as header, eyebrow, `h1`, subtitle, and CTAs rise `14px → 0`.

### 7.5 Radial Theme Wave, Agency & Accessibility
- Theme toggle (`src/lib/theme-transition.ts`) expands `clipPath: circle(0px → maxRadius)` from click `(x, y)` over `460ms`, muting child transitions via `html.is-theme-transitioning`.
- Ambient loops expose an explicit pause control (`[loop_active ❚❚]` / `[loop_paused ▶]`, `aria-pressed`) and pause `requestAnimationFrame` when `document.hidden` is `true`.
- Drag regions declare `touch-action: pan-y`. Hover effects mirror on `:focus-visible` / `:focus-within`. Synchronized diagrams support roving `tabindex` + `ArrowLeft`/`ArrowRight`/`Home`/`End`.
- `prefers-reduced-motion: reduce` collapses animations to `0.01ms`, skips the 4-stage intro, zeros scroll scrubbing, commits theme switches synchronously, and halts rAF.

---

## 8. Open Items

- The Figma menu-bar spec (`104:1451`) defines geometry only (sizes, radii, glyphs). The 75/25 neumorphic material is an implementation decision not yet reflected in Figma; update the file if the design source of truth should include it.
