# EU GDPR Cookie Consent & DAVE+R Frontend Resilience (`ΩΛΟΝ 502`)

This document specifies the EU GDPR & ePrivacy cookie consent architecture and the frontend resilience controls adapted from **DAVE+R (`v1.2.4`)** for **ΩΛΟΝ 502**.

---

## 1. EU GDPR & ePrivacy Cookie Consent (`GdprCookieNotice.astro` & `cookie-consent.ts`)

### 1.1 Discreet Glassmorphism & Strict `<= 5%` Viewport Budget
- **First-Layer Capsule (`#gdpr-cookie-bar`):** Anchored at the bottom center of the viewport (`position: fixed`, `height: 38px`, `max-height: 40px`, `border-radius: 999px`) using monochrome frosted glass (`var(--frosted-card-bg)`, `backdrop-filter: blur(16px)`, `var(--frosted-card-border)`).
- **Strict Viewport Area Compliance (`<= 5%`):**
  - Desktop (`1440×900`): Single horizontal pill (`~460–510px × 38px`, `< 1.6%` of viewport area).
  - Mobile (`390×844`): Compact label (`Cookies · GDPR`) + controls (`~285–325px × 38px`, `~3.3%–3.8%` of viewport area, strictly `<= 5%`).
- **Equal Prominence (Zero Dark Patterns):** Both **Necessary / Απαραίτητα** (`[data-cookie-necessary]`) and **Accept / Αποδοχή** (`[data-cookie-accept]`) share identical height (`28px`), typography, border weight, and hover contrast.
- **Consent Withdrawal (GDPR Art. 7(3)):** Every page footer (`SiteFooter.astro`) exposes a 1-click **`Ρυθμίσεις Cookies` / `Cookie Settings`** button (`[data-open-cookie-settings]`) that reopens the granular `<dialog id="gdpr-preferences-dialog">` modal.

### 1.2 Storage & Cookie Inventory

| Key / Cookie | Category | Purpose | Retention | Gate Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `olon_cookie_consent` | Strictly Necessary | Stores `{ v: 1, mode, necessary: true, external, updatedAt }` in `localStorage` + `SameSite=Lax` cookie | `180` days | Written on explicit choice |
| `olon_csrf` | Strictly Necessary | `HttpOnly; Secure; SameSite=Strict` signed CSRF token (`/.netlify/functions/csrf`) | Session | Required for contact submission |
| `olon-lang`, `cms502-theme` | Strictly Necessary (UI) | Active locale (`el`/`en`) and monochrome Light/Dark preference | Persistent (`localStorage`) | Local-only, zero tracking |
| Cloudflare Turnstile & 500px Live Refresh | Optional External | Loads `challenges.cloudflare.com` widget in `ContactDispatchForm.astro` | External | Blocked until `hasExternalConsent() === true` |

---

## 2. DAVE+R Frontend Resilience Controls Applied

1. **Adverse-Action Fallback UX & Reason Codes (`C-C5`, `C-C7`):**
   - `ContactDispatchForm.astro` and `NewsletterDispatchForm.astro` surface a discreet frosted fallback panel (`REF: CONSENT_NECESSARY_ONLY`, `TURNSTILE_BLOCKED`, `RATE_LIMITED`, `CSRF_SESSION`, `NETWORK_UNAVAILABLE`, `HTTP_<status>`) with **Copy message** and prefilled **`mailto:fotispastrakis@gmail.com`** triggers so legitimate readers are never dead-ended by ad-blockers or rate limits.
2. **Client Signal De-Correlation (`C-C2`):**
   - `ContactDispatchForm.astro` records a fresh `mountedTimestamp` across Astro `<ClientRouter />` navigations and runs a client-side `3050ms` readiness dwell timer before unlocking submit on fast password-manager autofill, preventing false-positive `< 3s` server rejections.
3. **500px Upstream Image Connectivity Fallback (`B-B3`):**
   - `src/pages/other-arts/photography/index.astro` and `[slug].astro` deduplicate `photos-500px` refresh requests into a single shared session promise and swap repeatedly failing images to `public/media/photography/plate-fallback.svg` (`CLS = 0`).
4. **Shadow CSP & Permissions-Policy (`A-A3`, `A-A1`):**
   - `netlify.toml` and `scripts/preview-dist.mjs` serve `Permissions-Policy` (`camera=(), microphone=(), geolocation=(), payment=(), usb=()`) and `Content-Security-Policy-Report-Only` explicitly permitting Astro inline scripts, Pagefind WASM (`'wasm-unsafe-eval'`), Cloudflare Turnstile, and 500px CDN domains.
5. **Narrative SVG Accessibility:**
   - Desktop and mobile SVGs in `src/components/DoubleDiamondJourney.astro` include `<title>`, causal `<desc>`, and `aria-labelledby` attributes describing the 4-phase progression (*Origins → Method → Friction → Synthesis*).
