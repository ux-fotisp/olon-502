---
name: astrolabe-motion-blueprints
description: >-
  Reusable Astro, SVG, CSS, and TypeScript blueprints implementing the locked
  monochrome astrolabe circular motif, shortest-arc upright gimbal wheels,
  differential parallax, 3-layer hover dials, 4-stage entrance choreography,
  and reduced-motion guards. Use whenever building or refining circular,
  orbital, dial, or motion-heavy UI components.
---

# Astrolabe Motion Blueprints

Always obey `.agent/rules/interaction-motion-lock.md` and `docs/DESIGN_SYSTEM.md` (Section 7). Use these exact patterns instead of inventing new curves, springs, or heavy ring borders.

## 1. Sub-Pixel Dotted Compass Ring (SVG + CSS)

```astro
<svg class="compass-ring" viewBox="0 0 200 200" aria-hidden="true">
  <circle cx="100" cy="100" r="98" />
</svg>
```

```css
.compass-ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.compass-ring circle {
  fill: none;
  stroke: var(--fg);
  stroke-width: 1;
  stroke-linecap: round;
  stroke-dasharray: 0.1 5; /* local dials; use 0.1 20.3 / 0.1 27.4 on 2687px celestial rings */
}
```

## 2. Shortest-Arc Docking & Upright Gimbal (Discrete Wheel)

```ts
let turn = 0;
let cur = 0;
const count = nodes.length; // e.g. 3 (120deg) or 5 (72deg)
const stepDeg = 360 / count;

function pick(nextIndex: number) {
  let d = ((cur - nextIndex) % count + count) % count;
  if (d > count / 2) d -= count; // shortest modular arc (never spin the long way)
  turn += d * stepDeg;
  cur = nextIndex;

  // Align active node at 3-o'clock (+90deg) while counter-rotating every glyph upright
  spinner.style.rotate = `${turn + 90}deg`;
  nodes.forEach((node, j) => {
    const active = j === nextIndex;
    node.classList.toggle('on', active);
    node.setAttribute('aria-pressed', String(active));
    node.style.rotate = `${-turn - 90}deg`;
  });
}
```

Pair both `.spin` and `.node` with the exact same `transition: rotate 0.9s var(--e);`.

## 3. Three-Layer Work Dial Hover Harmonics

```css
.dial > .compass-ring { transition: rotate 0.9s var(--e); }
.dial > .sat { opacity: 0; rotate: -90deg; transition: opacity 0.45s var(--e), rotate 1.2s var(--e); }
.dial > .g { transition: rotate 0.8s var(--e); }

.work:hover .dial,
.work:focus-within .dial {
  background: var(--fg);
  color: var(--bg);
  border-color: var(--fg);
}
.work:hover .compass-ring,
.work:focus-within .compass-ring { rotate: 60deg; }
.work:hover .sat,
.work:focus-within .sat { opacity: 1; rotate: 30deg; }
.work:hover .dial > .g,
.work:focus-within .dial > .g { rotate: 45deg; }
```

## 4. Hermite Smoothstep & Reduced-Motion rAF Guard

```ts
const smoothstep = (x: number) => x * x * (3 - 2 * x);
const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
let rafId: number | null = null;

function stopFrame() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function scheduleFrame(tick: (now: number) => void) {
  if (rm.matches || document.hidden) {
    stopFrame();
    tick(performance.now());
    return;
  }
  if (rafId === null) {
    rafId = requestAnimationFrame((now) => {
      rafId = null;
      tick(now);
      if (!rm.matches && !document.hidden) scheduleFrame(tick);
    });
  }
}
```

## 5. Pre-Commit Motion Verification Checklist
- Zero bounce/spring/overshoot curves introduced (only `--e` and `--ease-calm`).
- Dotted rings use `stroke-linecap: round` and sub-pixel dasharrays.
- Every orbiting icon remains upright during and after rotation.
- Hover states mirror on `:focus-visible` / `:focus-within`.
- Draggable regions declare `touch-action: pan-y`.
- Inverted surfaces re-scope opposing `--btn-*` tokens for WCAG AA contrast.
- `prefers-reduced-motion: reduce` collapses animations, skips intros, and pauses rAF.
- Main Menu files (`SiteHeader.astro`, `OrbitalMenuModal.astro`, `BrandOrbitRingIcon.astro`, `MenuHexagramIcon.astro`) untouched.
