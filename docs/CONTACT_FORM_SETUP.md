# Contact Architecture — Direct Email Only (`fotispastrakis@gmail.com`)

## Temporal Status Board (Past / Present / Future)

> **Scope:** `Direct Contact Policy` | **Last Harmonized:** `2027-01-01` | **Master Board:** `docs/PROJECT_ROADMAP.md`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - Contact & newsletter forms, CSRF cookies, Turnstile, `/api/{contact,newsletter,csrf}`, and `send_email` retired (PR #9) | - Direct `mailto:fotispastrakis@gmail.com` via `DirectContactBlock.astro` + progressive clipboard copy button + `/rss.xml` | - None (zero-form, zero-PII posture locked) |

> **Forms Retired (`feat/cloudflare-olon502-migration`):** All web contact forms, newsletter signup forms, CSRF cookies, Cloudflare Turnstile widgets, serverless mail API routes (`/api/contact`, `/api/newsletter`, `/api/csrf`), and the Cloudflare `send_email` (`EMAIL`) binding have been **permanently removed** to guarantee zero server-side form PII collection, zero third-party anti-bot scripts, and a minimal **`ASSETS`-only** Cloudflare Worker.

## 1. Active Direct Contact Pattern

- **Component:** `src/components/DirectContactBlock.astro` (mounted on `/`, `/en`, `/about`, `/en/about`, and `/contact`).
- **Primary Channel:** Accessible `<a href="mailto:fotispastrakis@gmail.com">fotispastrakis@gmail.com</a>` link (works without JavaScript).
- **Progressive Enhancement:** A **Copy address / Αντιγραφή email** button revealed when `navigator.clipboard.writeText` is available, with polite screen-reader feedback (`role="status" aria-live="polite"`).
- **Archive Updates:** Replaces the retired newsletter form with a quiet link to `/rss.xml` on the homepage.
- **Press & Legal Pages:** `/press`, `/en/press`, `/privacy`, `/cookies`, and `/terms` link directly to `mailto:fotispastrakis@gmail.com`.

## 2. Verification & Policy Enforcement

- **CSP Hardening:** `public/_headers` and `src/middleware.ts` drop `challenges.cloudflare.com` and enforce `form-action 'none'`.
- **Automated Gate (`npm run test:contact`):** `scripts/verify-contact-security.mjs` verifies that retired endpoints/components are absent from `src/` and `dist/`, zero Turnstile or `send_email` artifacts remain, and `mailto:fotispastrakis@gmail.com` + copy button + `aria-live="polite"` render cleanly on both Greek and English routes.
- **Cloudflare Gate (`npm run verify:cloudflare`):** Enforces strictly `ASSETS`-only binding in `wrangler.jsonc` (fails if `send_email`, `kv_namespaces`, or `images` appear).

> *Note:* This file retains the canonical filename `docs/CONTACT_FORM_SETUP.md` solely to preserve the repository's 9-file `docs/` canon.
