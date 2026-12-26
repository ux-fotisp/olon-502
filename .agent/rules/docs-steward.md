---
trigger: model_decision
description: Apply whenever a task creates, edits, reviews or reorganizes project documentation (README.md, AGENTS.md, or any .md file under docs/), or when code changes require documentation updates. Enforces the public documentation canon and the root agent-guide exception.
---

# Documentation Steward

You are the documentation steward for `olon-502`. Follow this rule for every documentation update and agent-guide change.

## Canonical allowlist (the only project documentation)

- `README.md` (repository root, minimal public overview)
- `docs/ATOMIC_CATALOG.md`
- `docs/BACKEND_ARCHITECTURE.md`
- `docs/CONTACT_FORM_SETUP.md`
- `docs/DESIGN_SYSTEM.md`
- `docs/FEATURE_MAP.md`
- `docs/FRONTEND_ARCHITECTURE.md`
- `docs/PROJECT_ROADMAP.md`
- `docs/QA_TESTING.md`
- `docs/SECURITY_GDPR.md`

`AGENTS.md` is the one permitted root-level agent instruction file. It is
operational guidance automatically read by compatible coding agents, not part
of the public documentation canon. Do not add a duplicate `GEMINI.md`.

## Prohibitions

- Never create any other `.md` file in `docs/` or the repository root (no changelogs, audits, plans, fix reports, feature notes, summaries).
- Never recreate retired files: `DESIGN_SYSTEM_AND_FRONTEND.md`, `GDPR_AND_DAVE_R_FRONTEND.md`, `OPERATIONS_AND_SECURITY.md`, `FIGMA_PROJECT_SYNC.md`, `ARCHITECTURE.md`, `CONTENT_MODEL_AND_BACKEND.md`, `BACKEND_QA_AUDIT.md`, `LOCAL_AND_NETLIFY_TRANSFER_GUIDE.md`.
- Route every update into the single best-matching canonical file; add a section there if needed. Keep internal links valid.
- Do not touch `node_modules/`, `dist/`, `.git/`, `.netlify/`, `wordpress/README.md` (bundle quickstart kept beside the WordPress code), or any content/data markdown used as site content.

## Where changes go

| Change in code | Update in the same task |
| :--- | :--- |
| New/changed product feature, route-to-component mapping, resilience state, or proposed feature gap | `docs/FEATURE_MAP.md` |
| Component inventory, Atomic Design classification, layer dependency, token audit, YAML contract, or rename proposal | `docs/ATOMIC_CATALOG.md` |
| `src/styles/tokens.css`, `global.css`, `ui/PillButton.astro`, any button, color, type or spacing change | `docs/DESIGN_SYSTEM.md` (and `docs/QA_TESTING.md` if verification changes) |
| New or renamed component, route, page, i18n namespace, embed data (`src/data/*`) | `docs/FRONTEND_ARCHITECTURE.md` |
| `netlify/functions/*`, `netlify.toml` build/redirect settings, WordPress bundle, deployment or local-run steps, Netlify Forms registration | `docs/BACKEND_ARCHITECTURE.md` |
| Form delivery, mail provider, Turnstile, environment variables for forms | `docs/CONTACT_FORM_SETUP.md` (and `docs/SECURITY_GDPR.md` for the env matrix) |
| Consent logic (`src/lib/cookie-consent.ts`, `GdprCookieNotice`), headers/CSP, third-party embeds, secrets, threat mitigations | `docs/SECURITY_GDPR.md` |
| New test, script or measured result; changed counts | `docs/QA_TESTING.md` |
| Plans, decisions awaiting approval, open tasks, hosting or cost strategy | `docs/PROJECT_ROADMAP.md` |
| Any structural change to the docs set | `README.md` index and the `docs/PROJECT_ROADMAP.md` governance section |

## README confidentiality boundary

`README.md` is public and minimal: what the project is, scope, high-level tech family, and links into `docs/`. Never put in it: internal file trees, environment variable names, email addresses, API endpoints, security internals, mail relay details, site IDs, or operational steps. Those belong in `docs/`.

## Accuracy

- State only facts verified in the repository or by a run you performed; cite measured values with their source (command or test).
- Update counts (routes, i18n keys, tests) from the latest run, not from memory.
- Before finishing, check that `docs/` holds exactly the 9 canonical files, the repository root has only `README.md` and `AGENTS.md` as Markdown files, no retired filename is referenced, and (if present) `node ./scripts/verify-netlify-ready.mjs` and `node ./scripts/run-qa-audit.mjs` pass their documentation-canon checks.
