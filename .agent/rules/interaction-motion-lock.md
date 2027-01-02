---
trigger: always_on
description: Hard-locks the ΩΛΟΝ 502 monochrome astrolabe circular motif, two-curve easing, differential parallax, shortest-arc upright gimbal rules, 4-stage entrance choreography, tactile 75/25 polarity, and motion accessibility invariants across every UI generation.
---

# Interaction Design & Circular Motion Lock (`olon502`)

Every new or modified UI component, SVG composition, animation, transition, or interactive control in `olon502` MUST obey these 6 laws. Full formulas and tables live in `docs/DESIGN_SYSTEM.md` (Section 7); reusable Astro/SVG/CSS templates live in `.agent/skills/astrolabe-motion-blueprints/SKILL.md`.

## 1. Monochrome Astrolabe Spatial Grammar
- Circles use `fill: none`, `stroke: var(--fg)`, `stroke-linecap: round`, and sub-pixel dotted dasharrays (`0.1 5` on local dials/wheels; `0.1 20.3` and `0.1 27.4` on full-viewport celestial rings). Never use heavy solid strokes for decorative orbits.
- Divide `360°` into regular harmonic polygons around a **stationary central anchor**: `9°` (40 symbols, antipodal resonance `i` at `1.55×` + twin `(i + 20) % 40` at `1.25×`, non-active dimmed to `0.28`), `60°` (6 satellites), `72°` (5 pentagon menu nodes), `90°` (4 cardinal arcs), `120°` (3 matrix nodes around an upright portrait with `filter: grayscale(0.7) contrast(1.1)`).
- **HARD LOCK — Circular Main & Orbital Menu (Mobile AND Desktop):** The 5-node `72°` circular pentagon Orbital Menu (`OrbitalMenuModal.astro`) is strictly locked as circular across **both desktop and mobile viewports** (`min(74vw, 286px)` circle, `4.85rem` nodes, `2.32rem` close orb, `2.15rem` hub icons at `<= 560px`). Never collapse `.radial` to a rectangular card or stacked list at any breakpoint (`<= 560px` / `<= 480px`), never hide `.radial-outer-ring`, and never alter `SiteHeader.astro`, `OrbitalMenuModal.astro`, `BrandOrbitRingIcon.astro`, or `MenuHexagramIcon.astro` unless explicitly unlocked in writing by the human.

## 2. Two-Curve Easing & Proportional Timing
Use only the two canonical curves from `src/styles/tokens.css` — **zero bounce, zero elastic, zero overshoot**:
- `--e: cubic-bezier(0.4, 0, 0.2, 1)` — tactile state inversions, rotations, pointer responses.
- `--ease-calm: cubic-bezier(0.22, 1, 0.36, 1)` — calm entrances settling into rest.

Scale duration strictly by spatial mass:
- Micro-tactile (`160ms–240ms`): pill hover lift (`-1px`), active press (`+1px`).
- Surface & theme polarity (`350ms–460ms`): monochrome inversion (`450ms`), radial `clipPath` theme wave (`460ms`).
- Glyph & path articulation (`450ms–800ms`): medallion `+90°` (`450ms–500ms`), arrow `+45°`, `stroke-dashoffset` (`650ms`), core dial glyph `+45°` (`800ms`).
- Orbital macro-rotation (`900ms–1200ms`): wheel step (`900ms`), satellite ring sweep (`1200ms`).

## 3. Differential Parallax, Shortest-Arc Docking & Upright Gimbal
- Concentric rings rotate at distinct angular speeds (e.g., symbols `+1.0×`, dotted guides `-0.5×`, cardinal arcs `+0.25×` scroll scrub, golden-angle outer particles opposing drift).
- Scroll-driven split/dock interpolates via Hermite smoothstep `s(x) = x^2 * (3 - 2 * x)` and pointer drag decays exponentially (`exp(-dt * 2.2)`).
- Discrete orbital wheels always take the **shortest modular arc** (`d ∈ {-1, 0, +1}` for 3 nodes — never spin `240°` the long way) and counter-rotate every orbiting node by `-turn` at the exact same duration and easing so glyphs remain strictly upright.
- Multi-layer hover dials invert polarity (`--fg` fill, `--bg` ink) and articulate layers at distinct angles (`+60°` ring, `+45°` core glyph, `-90° → +30°` satellite bloom).

## 4. Four-Stage Entrance Choreography ("Geometry Before Content")
On initial hero entrances (`scrollY <= 120`), assemble outward-in over `~2480ms`, keeping SVGs hidden (`data-positioned="true"` guard) until synchronously positioned:
1. Compass rings expand (`20ms–200ms`, `scale(0.76 → 1)`).
2. Celestial particles & cardinal arcs bloom (`460ms`, `scale(0.90 → 1)`).
3. Perimeter symbols stagger in (`960ms + i * 14ms`, `scale(0.22 → 1)`).
4. Brand mark (`Φ`) & typography rise (`1540ms–1980ms`, `translateY(14px → 0)`).

## 5. Tactile Polarity & Radial Theme Wave
- Orbs and pill buttons use the 75% neumorphic / 25% glassmorphic `--btn-*` material (raised at rest, concave inset on `:active`/`aria-pressed="true"`/`aria-expanded="true"`/`.on`).
- Any fixed or inverted surface MUST re-scope opposing `--btn-*` tokens locally to preserve WCAG AA contrast (`≥ 4.5:1` text, `≥ 3:1` UI boundaries).
- Light ↔ Dark theme transitions expand a circular `clipPath` wave (`0px → maxRadius`) from the trigger `(x, y)` coordinates over `460ms`, temporarily disabling child transitions via `html.is-theme-transitioning`.

## 6. Agency, Touch Safety & Accessibility
- Ambient loops provide an explicit pause toggle (`aria-pressed`) and halt `requestAnimationFrame` whenever `document.hidden` is `true`.
- Interactive radial/drag surfaces set `touch-action: pan-y` so vertical scrolling is never hijacked.
- Every `:hover` choreography pairs with `:focus-visible` or `:focus-within`; synchronized diagrams support roving `tabindex` + `ArrowLeft`/`ArrowRight`/`Home`/`End`.
- `@media (prefers-reduced-motion: reduce)` collapses transitions/animations to `0.01ms`, skips the 4-stage intro, zeros scroll scrubbing, commits theme switches immediately, and stops rAF loops.
