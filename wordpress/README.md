# Headless WordPress Backend — `wp-jamstack-cms-502`

A calm, zero-bloat Headless WordPress writing studio and `WPGraphQL` API built specifically for **Posts**, **Poems**, an **Origin-Story Home Page** (*what this is & how it started*), and an **About Page**—designed to pair with the **Cloudflare Workers + Static Assets** frontend (`https://olon502.com`) at **near-zero cost ($0–$2/month)**.

## Temporal Status Board (Past / Present / Future)

> **Scope:** `Headless WordPress Bundle` | **Last Harmonized:** `2027-01-01` | **Master Board:** `docs/PROJECT_ROADMAP.md`

| Past (Retired / Completed) | Present (Live / Active Baseline) | Future (Planned / Queued) |
| :--- | :--- | :--- |
| - `class-netlify-sync.php` (`CMS_502_Netlify_Sync`) and Netlify Build Hook URLs retired (PRs #10 & #12) | - `CMS_502_Jamstack_Sync` dispatches minimal secret-free GitHub `repository_dispatch` (`wordpress-content-updated`) | - Optional hosted WordPress Admin activation (`WP_GRAPHQL_URL`, `CMS_502_PREVIEW_SECRET`, `CMS_502_GITHUB_DISPATCH_TOKEN`) |

---

## What Is Included

* **`plugins/cms-502-core/`** — Custom zero-dependency WordPress plugin:
  * Registers **Poems (`poem`)** as a first-class entity alongside **Posts (`post`)**, complete with a Verse-first Gutenberg canvas, optional *Epigraph / Dedication*, *Composition Note*, *Spoken-Word Audio Reading* picker, and strict stanza/line-break preservation.
  * Automatically computes reading time on prose **Posts**.
  * Adds design-agnostic semantic slots on the **Home** landing page (*Hero Headline*, *What This Is*, *How It Started*, *Primary CTA*, and *Curated Entries*) and the **About** page (*Lead Statement*, *Colophon*).
  * Shares thematic **Categories** across both Posts and Poems with subtle design-system **Accent Tokens** (`neutral`, `terracotta`, `sage`, `slate`, `ink`).
  * Declutters `wp-admin` into a quiet **502 Writing Studio** (removes Comments, pingbacks, XML-RPC, and dashboard noise).
  * Connects directly to **GitHub Actions → Cloudflare Workers** via `includes/class-jamstack-sync.php` (`CMS_502_Jamstack_Sync`): shutdown-dispatched non-blocking `repository_dispatch` (`event_type: "wordpress-content-updated"`), a 1-click **⚡ Publish to Jamstack** button in the top Admin Bar, internal Gutenberg permalink rewriting to relative Jamstack routes, and passwordless token-verified Draft Previews (`cms502DraftPreview`).
* **`themes/cms-502-headless/`** — Minimal headless WordPress theme:
  * Uses `theme.json` + `editor-style.css` to give Gutenberg calm literary serif typography and hides 60+ noisy legacy widget blocks.
  * Redirects logged-out public visitors to `https://olon502.com` when `Headless Public Redirect` is enabled.
* **`graphql-queries.graphql`** — Ready-to-run GraphQL queries for every page, entity, unified feed (`cms502Entries`), and draft preview (`cms502DraftPreview`).
* **`scripts/`** — Operational automation:
  * `bootstrap-wp.sh` — Idempotent local/VPS container & content bootstrap.
  * `vps-provision.sh` — Ubuntu 22.04/24.04 Mode B Always-Free VPS Docker + UFW + swap + Caddy HTTPS deployer.
  * `configure-jamstack.ps1` — Programmatic `BE-03` CLI configurator for **Settings → Jamstack 502** (`npm run wp:configure`).
  * `package-zips.ps1` — Builds POSIX-clean `.zip` archives for any WordPress host.
  * `verify-graphql.ps1` — Automated PHP syntax lint + live `/graphql` end-to-end smoke test.
  * `verify-be03.ps1` — End-to-end Mode B (`Caddyfile`, Compose overlay) + `BE-03` dispatch/cooldown/Astro `/preview`/`302` verification (`npm run wp:verify:be03`).
  * `backup-content.ps1` & `restore-content.ps1` — 1-command database (`.sql`), portable WordPress XML (`.wxr.xml`), and media (`uploads.tar.gz`) snapshots.

---

## Quick Start Option 1: Docker Compose ($0 Local Setup — 1 Command)

1. Open a terminal in `wordpress/`:
   ```powershell
   Copy-Item .env.example .env
   docker compose up -d
   ```
2. Wait ~20–30 seconds for `wp-setup` to install WordPress, activate **WPGraphQL**, **`cms-502-headless`**, and **`cms-502-core`**, and seed starter content.
   ```powershell
   docker compose logs -f wp-setup
   ```
3. Open your Writing Studio:
   * **WP Admin:** `http://localhost:8080/wp-admin` (Default local login from `.env`: `editor502` / `change-me-locally-502!`)
   * **GraphQL Endpoint:** `http://localhost:8080/graphql`
   * **GraphiQL Explorer:** Inside `wp-admin` → **GraphQL → GraphiQL IDE**

---

## Quick Start Option 2: LocalWP GUI or Cloud / ~$2 Shared PHP Host

1. Package the plugin and headless theme into Linux/PHP-compatible `.zip` files:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\package-zips.ps1
   ```
   Generates `wordpress/dist-zips/cms-502-core.zip` and `wordpress/dist-zips/cms-502-headless.zip`.
2. Install & activate **WPGraphQL**, upload both `.zip` files, set Permalinks to **Post name**, and assign static `Home` page under **Settings → Reading**.

---

## Connecting to GitHub Actions & Cloudflare Workers (Settings → Jamstack 502)

1. In GitHub, create a fine-grained Personal Access Token scoped to trigger `repository_dispatch` on `ux-fotisp/olon-502`, and define it in `wp-config.php`:
   ```php
   define( 'CMS_502_GITHUB_DISPATCH_TOKEN', '<your-token>' );
   ```
2. In WordPress: go to **Settings → Jamstack 502**:
   * **Jamstack Frontend URL:** `https://olon502.com`
   * **GitHub Dispatch URL:** `https://api.github.com/repos/ux-fotisp/olon-502/dispatches`
   * **Draft Preview Secret Token:** Copy this value and set it as `CMS_502_PREVIEW_SECRET` on the Cloudflare Worker (alongside `WP_GRAPHQL_URL=https://your-wp-domain.com/graphql` in both GitHub Variables and Worker vars).
   * Check **Headless Public Redirect** once WordPress is hosted on a cloud subdomain (e.g., `cms.olon502.com`).

---

## Quick Start Option 3: Mode B — Always-Free Cloud VPS + Caddy HTTPS ($0/mo)

1. Provision an Ubuntu 22.04/24.04 Always-Free VPS and point an `A`/`AAAA` DNS record to its public IP.
2. Clone the repo on the VPS and prepare `wordpress/.env.prod`:
   ```bash
   cd wordpress
   cp .env.prod.example .env.prod
   # Edit CMS_DOMAIN, WP_SITE_URL, DB/Admin passwords, JAMSTACK_FRONTEND_URL,
   # GITHUB_DISPATCH_URL, and CMS_502_PREVIEW_SECRET
   sudo bash ./scripts/vps-provision.sh
   ```
3. To update or audit **Settings → Jamstack 502** locally via CLI (`BE-03`):
   ```powershell
   npm run wp:configure -- -FrontendUrl "https://olon502.com" -DispatchUrl "https://api.github.com/repos/ux-fotisp/olon-502/dispatches" -RedirectPublicFrontend 1
   npm run wp:verify:be03
   ```
