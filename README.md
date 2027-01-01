# ΩΛΟΝ 502

A bilingual (Greek / English) literary and visual archive: poems, publications, music, photography and other crafts, presented through a monochrome orbital interface.

## Temporal Status Board (Past / Present / Future)

> **Scope:** `Project Overview` | **Last Harmonized:** `2027-01-01` | **Master Board:** `docs/PROJECT_ROADMAP.md`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - Netlify hosting, serverless functions, Netlify Forms, and Pagefind search retired | - Static-first Astro 5 archive hosted on **Cloudflare Workers + Static Assets** (`ASSETS`-only) at `olon502.com` | - `OBS-01` Mobile About Orbit & `OBS-02` Category Gateway (see `docs/PROJECT_ROADMAP.md`) |
| - Web contact/newsletter forms, CSRF, and Turnstile retired | - Bilingual EL/EN archive, self-hosted `GFS Neohellenic`, lazy JSON search, direct email contact, consent-gated embeds | - Optional hosted WordPress writing studio |

## About

ΩΛΟΝ 502 is a static-first website with a calm, typographic design (self-hosted `GFS Neohellenic`, light and dark themes) and an interactive orbital navigation. Content is bilingual, searchable, and designed for accessibility and privacy: no advertising or analytics trackers, no web forms, and third-party media loads only with the visitor's consent.

## Built with

Astro, TypeScript, static JSON internationalization, bilingual client-side search, **Cloudflare Workers + Static Assets** (`ASSETS`-only), and an optional headless WordPress writing studio.

## Documentation

All technical documentation lives in [`docs/`](./docs):

| Document | Contents |
| :--- | :--- |
| [Feature Map](./docs/FEATURE_MAP.md) | Product features, routes, schemas, resilience states, traceability |
| [Atomic Catalog](./docs/ATOMIC_CATALOG.md) | Tokens, Atomic Design inventory, layers, contracts, naming audit |
| [Frontend Architecture](./docs/FRONTEND_ARCHITECTURE.md) | Routes, components, navigation, direct contact, media embeds |
| [Design System](./docs/DESIGN_SYSTEM.md) | Palette, typography, buttons, Figma mapping |
| [Backend Architecture](./docs/BACKEND_ARCHITECTURE.md) | Cloudflare Workers runtime, content model, local run and deployment |
| [Contact Form Setup](./docs/CONTACT_FORM_SETUP.md) | Direct email contact policy (forms retired) |
| [Security & GDPR](./docs/SECURITY_GDPR.md) | Privacy, consent, headers, TDM opt-out, operations |
| [QA & Testing](./docs/QA_TESTING.md) | Verification suites and results |
| [Project Roadmap](./docs/PROJECT_ROADMAP.md) | Master Kanban board, milestones, open items |

## License

All rights reserved by the author unless stated otherwise.
