# Headless WordPress Backend — `wp-jamstack-cms-502`

A calm, zero-bloat Headless WordPress writing studio and `WPGraphQL` API built specifically for **Posts**, **Poems**, an **Origin-Story Home Page** (*what this is & how it started*), and an **About Page**—designed to pair with a **Netlify** Jamstack frontend at **near-zero cost ($0–$2/month)**.

---

## What Is Included

* **`plugins/cms-502-core/`** — Custom zero-dependency WordPress plugin:
  * Registers **Poems (`poem`)** as a first-class entity alongside **Posts (`post`)**, complete with a Verse-first Gutenberg canvas, optional *Epigraph / Dedication*, *Composition Note*, *Spoken-Word Audio Reading* picker, and strict stanza/line-break preservation.
  * Automatically computes reading time on prose **Posts**.
  * Adds design-agnostic semantic slots on the **Home** landing page (*Hero Headline*, *What This Is*, *How It Started*, *Primary CTA*, and *Curated Entries*) and the **About** page (*Lead Statement*, *Colophon*) so content can be authored now and visually styled later.
  * Shares thematic **Categories** across both Posts and Poems with subtle design-system **Accent Tokens** (`neutral`, `terracotta`, `sage`, `slate`, `ink`).
  * Declutters `wp-admin` into a quiet **502 Writing Studio** (removes Comments, pingbacks, XML-RPC, and dashboard noise).
  * Connects directly to **Netlify**: shutdown-dispatched non-blocking Build Hook rebuilds (no passive `WP-Cron` dependency), a 1-click **⚡ Publish to Netlify** button in the top Admin Bar, internal Gutenberg permalink rewriting to relative Jamstack routes, and passwordless token-verified Draft Previews (`cms502DraftPreview`).
* **`themes/cms-502-headless/`** — Minimal headless WordPress theme:
  * Uses `theme.json` + `editor-style.css` to give Gutenberg calm literary serif typography and hides 60+ noisy legacy widget blocks.
  * Redirects logged-out public visitors to the Netlify site when `Headless Public Redirect` is enabled.
* **`graphql-queries.graphql`** — Ready-to-run GraphQL queries for every page, entity, unified feed (`cms502Entries`), and draft preview (`cms502DraftPreview`).
* **`scripts/`** — Operational automation:
  * `bootstrap-wp.sh` — Idempotent local container & content bootstrap.
  * `package-zips.ps1` — Builds POSIX-clean `.zip` archives for any WordPress host.
  * `verify-graphql.ps1` — Automated PHP syntax lint + live `/graphql` end-to-end smoke test.
  * `backup-content.ps1` & `restore-content.ps1` — 1-command database (`.sql`), portable WordPress XML (`.wxr.xml`), and media (`uploads.tar.gz`) snapshots.

---

## Quick Start Option 1: Docker Compose ($0 Local Setup — 1 Command)

1. Open a terminal in `C:\Users\fotis\Projects\wp-jamstack-cms-502\wordpress`:
   ```powershell
   Copy-Item .env.example .env
   docker compose up -d
   ```
2. Wait ~20–30 seconds for the `wp-setup` container to finish installing WordPress, activating **WPGraphQL**, activating **`cms-502-headless`** & **`cms-502-core`**, and seeding starter content (`Home`, `About`, sample Post, and sample Poem).
   ```powershell
   docker compose logs -f wp-setup
   ```
3. Open your Writing Studio:
   * **WP Admin:** `http://localhost:8080/wp-admin` (Default local login from `.env`: `editor502` / `change-me-locally-502!`)
   * **GraphQL Endpoint:** `http://localhost:8080/graphql`
   * **GraphiQL Explorer:** Inside `wp-admin` → **GraphQL → GraphiQL IDE** (paste any query from `graphql-queries.graphql`).

---

## Quick Start Option 2: LocalWP GUI or Cloud / ~$2 Shared PHP Host

1. Package the plugin and headless theme into Linux/PHP-compatible `.zip` files:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\package-zips.ps1
   ```
   This generates:
   * `wordpress/dist-zips/cms-502-core.zip`
   * `wordpress/dist-zips/cms-502-headless.zip`
2. On your WordPress site (LocalWP, Oracle Always-Free VPS, or budget shared host):
   * Go to **Settings → Permalinks** and select **Post name** (`/%postname%/`).
   * Go to **Plugins → Add New**, install & activate **WPGraphQL** (the only external plugin needed).
   * Go to **Plugins → Add New → Upload Plugin**, upload `cms-502-core.zip`, and click **Activate**.
   * Go to **Appearance → Themes → Add New → Upload Theme**, upload `cms-502-headless.zip`, and click **Activate**.
   * Create two pages (`Home` and `About`), then under **Settings → Reading**, set **Your homepage displays → A static page → Homepage: Home**.

---

## Connecting to Netlify (Settings → Jamstack 502)

1. In Netlify: go to **Project configuration → Continuous deployment → Build hooks → Add build hook** (name it `WordPress 502 Publish`) and copy the generated `https://api.netlify.com/build_hooks/...` URL.
2. In WordPress: go to **Settings → Jamstack 502**:
   * **Jamstack Frontend URL:** `https://your-site.netlify.app`
   * **Netlify Build Hook URL:** Paste your Netlify build hook URL.
   * **Draft Preview Secret Token:** Copy this token and add it in Netlify under **Environment variables** as `CMS_502_PREVIEW_SECRET` (alongside `WP_GRAPHQL_URL=https://your-wp-domain.com/graphql`).
   * Check **Headless Public Redirect** once your WordPress backend is hosted on a cloud subdomain (e.g., `cms.yourdomain.com`).
