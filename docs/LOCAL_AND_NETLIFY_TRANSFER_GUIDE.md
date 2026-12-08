# Local Execution & Netlify Transfer Guide — Olon 502 (`wp-jamstack-cms-502`)

This handbook documents every action required to **run Olon 502 locally** (with or without WordPress running) and **transfer/deploy the project into any Netlify account** at **$0/month**.

---

## Part 1 — Running the Project Locally

Local `.env` files (`.env` and `wordpress/.env`, both gitignored) are pre-provisioned automatically by `npm run local` (or can be copied manually from `.env.example` and `wordpress/.env.example`).

### Mode 1: Smart One-Command Launcher (Recommended)
From `C:\Users\fotis\Projects\wp-jamstack-cms-502`:
```powershell
npm run local
```
**What it does automatically:**
1. Provisions `.env` and `wordpress/.env` if missing.
2. Installs `node_modules/` if missing.
3. Checks if **Docker Desktop** is running:
   * **If Docker is running:** Boots the local Headless WordPress Writing Studio (`http://localhost:8080/wp-admin`), waits for `/graphql` readiness, and launches Astro connected to live WordPress.
   * **If Docker is stopped:** Automatically launches Astro at `http://localhost:4321` using the built-in **Seed Studio** dataset—zero setup blockers.

*(To skip the Docker check explicitly, run `npm run local:frontend` or `npm run dev`.)*

### Mode 2: Local Production Build + Pagefind WASM Search Preview
Because `@astrojs/netlify` compiles for Netlify Functions rather than `astro preview`, Olon 502 includes a dedicated local production server (`scripts/preview-dist.mjs`):
```powershell
npm run build
npm run preview
# -> Serves static dist/ + Pagefind WASM full-text search at http://localhost:4321
```

### Mode 3: Full Automated Local + Netlify Pre-Flight Verification
Run the complete verification pipeline (static build + Pagefind indexing + Netlify pre-flight audit + 14-route live HTTP smoke test) in one command:
```powershell
npm run verify
```

### Mode 4: Local Netlify Serverless Function Emulation (`/preview`)
To test Netlify Edge headers and the on-demand `/preview` serverless function locally under the Netlify runtime (`http://localhost:8888`):
```powershell
npm run netlify:dev
```
*(In standard `npm run dev`, you can also inspect draft preview layouts offline anytime at `http://localhost:4321/preview?demo=poem` and `http://localhost:4321/preview?demo=post`.)*

---

## Part 2 — Transferring the Project to a Netlify Account ($0 Free Tier)

The repository is pre-configured via [`netlify.toml`](../netlify.toml) (`publish = "dist"`, `command = "npm run build"`, `NODE_VERSION = "22"`, `node_bundler = "esbuild"`, `[template]`). No directory settings need to be entered manually in the Netlify UI.

### Transfer Option A: One-Click "Deploy to Netlify" Button (Fastest)
Click the button below (or in the repository [`README.md`](../README.md)) while signed into your target Netlify account:

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/ux-fotisp/olon-502)

* Clones `ux-fotisp/olon-502` into your GitHub/Netlify account.
* Prompts for `WP_GRAPHQL_URL` and `CMS_502_PREVIEW_SECRET` *(you may leave `WP_GRAPHQL_URL` blank on first deploy to launch immediately with Seed Studio content)*.
* Automatically provisions a **WordPress Build Hook** thanks to `[template] incoming-hooks = ["WordPress"]` in `netlify.toml`.

### Transfer Option B: Connect Existing GitHub Repo (`ux-fotisp/olon-502`) in Netlify UI
1. Log into [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project → GitHub**.
2. Select **`ux-fotisp/olon-502`** (Branch to deploy: `main`).
3. Netlify reads `netlify.toml` automatically (`Build command: npm run build`, `Publish directory: dist`).
4. Click **Add environment variables** (or configure later under **Project configuration → Environment variables**):
   * `WP_GRAPHQL_URL` = `https://cms.yourdomain.com/graphql` *(omit initially if deploying before cloud WordPress is online)*
   * `CMS_502_PREVIEW_SECRET` = *(32+ character random token matching WordPress → Settings → Jamstack 502; mark as **Contains secret values**)*
5. Click **Deploy site**. Within ~45 seconds your site is live on `https://<your-site>.netlify.app`.

### Transfer Option C: Transfer via Terminal (`Netlify CLI`)
From `C:\Users\fotis\Projects\wp-jamstack-cms-502`:
```powershell
npm run netlify:transfer
# Or deploy straight to production after linking:
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\deploy-netlify.ps1 -Production
```

---

## Part 3 — Post-Transfer Checklist (3 Minutes)

1. **Enable Zero-Code Form Capture (`quiet-dispatch`):**
   * In Netlify UI → **Forms** → click **Enable form detection** once, then trigger one redeploy so Netlify’s HTML parser activates `dist/__forms.html`.
2. **Connect Your Cloud or Shared-Host WordPress Studio:**
   * Package the backend bundles if needed (`npm run wp:package`), producing `wordpress/dist-zips/cms-502-core.zip` and `cms-502-headless.zip`.
   * On your WordPress instance: set Permalinks to **Post name** (`/%postname%/`), activate **WPGraphQL**, upload & activate `cms-502-core.zip` and `cms-502-headless.zip`.
3. **Wire the Netlify Build Hook & Preview URL:**
   * In Netlify UI → **Project configuration → Continuous deployment → Build hooks → Add build hook** (`WordPress 502 Publish`). Copy the `https://api.netlify.com/build_hooks/...` URL.
   * In WordPress → **Settings → Jamstack 502**:
     * **Jamstack Frontend URL:** `https://<your-site>.netlify.app` (or custom domain)
     * **Netlify Build Hook URL:** Paste the Netlify hook URL
     * **Draft Preview Secret Token:** Ensure this matches `CMS_502_PREVIEW_SECRET` on Netlify
     * **Headless Public Redirect:** Check this box once hosted on a cloud subdomain so public visitors redirect to Netlify.
