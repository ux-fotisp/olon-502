# Operations, Security & Troubleshooting Handbook — Olon 502

Authoritative Lead-Engineer reference for environment variable scoping, security hardening, content backup/migration, secret rotation, and incident troubleshooting.

---

## 1. Environment Variable Matrix & Scoping Rules

> **Netlify House Rules:**
> 1. Never place secrets in `netlify.toml` (values in `netlify.toml` are committed to Git and do **not** reach Serverless Functions at runtime).
> 2. Never prefix secrets with `PUBLIC_` (client-prefixed variables are inlined into public JavaScript bundles).
> 3. Keep local `.env` and `wordpress/.env` gitignored at all times.

| Variable | Plane | Required | Secret? | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `WP_GRAPHQL_URL` | Astro Build + Netlify Functions | Optional *(Seed fallback)* | No | Full URL to WordPress `/graphql` (e.g., `https://cms.domain.com/graphql`). Must include **Builds** + **Functions** scopes on Netlify. |
| `CMS_502_PREVIEW_SECRET` | Netlify Functions + WordPress | Yes *(for `/preview`)* | **Yes** | Shared constant-time token authenticating `/preview` against `cms502DraftPreview(id, token)`. Scope to **Builds** + **Functions** (exclude *Post processing* when marked secret in Netlify Secrets Controller). |
| `PUBLIC_SITE_URL` | Astro Build | Optional | No | Fallback canonical origin locally (`http://localhost:4321`). On Netlify, `URL` (production) and `DEPLOY_PRIME_URL` (previews) are used automatically. |
| `WP_FORCE_SEED` | Astro Build / Local Dev | Optional | No | Set to `true` to force local `src/lib/wp/seed.ts` content even if WordPress is reachable. |
| `NETLIFY_BUILD_HOOK_URL` | WordPress (`cms_502_settings`) | Yes *(for auto-publish)* | **Yes** | Stored in WordPress DB (**Settings → Jamstack 502**). Never exposed to public visitors or frontend bundles. |

---

## 2. Security Architecture & Threat-Mitigation Matrix

| Attack / Risk Vector | Architectural Mitigation in Olon 502 | Implementation File |
| :--- | :--- | :--- |
| **Public traffic / DDoS against PHP & MySQL** | 100% of public routes and `/_wp-media/*` images/audio are served statically by Netlify’s global Edge CDN; zero public requests hit WordPress. | `astro.config.mjs`, `src/lib/wp/media-mirror.ts` |
| **Direct discovery of hidden WordPress URL** | When `redirect_public_frontend` is enabled, logged-out visitors hitting the WP theme are `302`-redirected to the Netlify domain while `/wp-admin` and `/graphql` stay operational. | `wordpress/themes/cms-502-headless/index.php` |
| **Comment spam & XML-RPC brute-force** | Comments, pingbacks, trackbacks, and `xmlrpc.php` are disabled across post types, Admin UI, and filters; WP generator version headers are stripped. | `class-studio-ux.php` |
| **Timing attacks or leaked WP credentials on Draft Preview** | Uses dedicated `cms502DraftPreview(id, token)` validated with PHP’s constant-time `hash_equals()`. Zero WordPress user passwords or Application Passwords are stored on Netlify. | `class-graphql-api.php`, `src/pages/preview.astro` |
| **CDN caching of private unpublished drafts** | `/preview` explicitly sets `Cache-Control: private, no-store, no-cache, must-revalidate` and `X-Robots-Tag: noindex, nofollow` on the SSR response. | `src/pages/preview.astro` |
| **Duplicate indexing of Netlify Deploy Previews** | `robots.txt.ts` detects non-production Netlify `CONTEXT` (`deploy-preview`, `branch-deploy`) and emits `Disallow: /`. | `src/pages/robots.txt.ts` |
| **XSS / unsanitized meta inputs in `wp-admin`** | Every meta box verifies `wp_verify_nonce()` + `current_user_can()`, and sanitizes via `sanitize_text_field`, `esc_url_raw`, `absint`, `wp_kses_post`, or strict token enum allowlists. | `class-content-meta.php`, `class-netlify-sync.php` |
| **Form spam on reader email dispatches** | Combines Netlify’s Akismet filter with a hidden `netlify-honeypot="bot-field"` trap. | `public/__forms.html`, `NewsletterDispatchForm.astro` |

---

## 3. Standard Operating Procedures (SOPs)

### SOP-1: Pre-Release Quality Gate
Run before pushing infrastructure changes or transferring to Netlify:
```powershell
npm run verify
```
Executes `astro build` -> `pagefind --site dist` -> `verify-netlify-ready.mjs` -> `preview-dist.mjs --smoke-test` (14 live HTTP assertions).

### SOP-2: Packaging WordPress Plugin & Theme for Cloud / Shared Hosts
Windows `Compress-Archive` can write backslash (`\`) zip entries that fail to unpack subdirectories on Linux PHP hosts. Always use our `.NET ZipArchive` packager which enforces POSIX forward slashes (`/`):
```powershell
npm run wp:package
# Outputs:
#   wordpress/dist-zips/cms-502-core.zip
#   wordpress/dist-zips/cms-502-headless.zip
```

### SOP-3: Content Backup, Restore & Local-to-Cloud Migration
1. **Create Snapshot (from running local Docker stack):**
   ```powershell
   npm run wp:backup
   ```
   Generates `wordpress/backups/backup-YYYYMMDD-HHmmss/` containing:
   * `database.sql` (full MariaDB dump)
   * `content.wxr.xml` (portable WordPress XML importable via **WP Admin → Tools → Import** on any ~$2 shared PHP host without SSH/SQL access)
   * `uploads.tar.gz` (all uploaded artwork and Poem audio recordings)
2. **Restore Snapshot (with optional domain migration):**
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\wordpress\scripts\restore-content.ps1 -NewSiteUrl "https://cms.yourdomain.com"
   ```

### SOP-4: Rotating `CMS_502_PREVIEW_SECRET`
1. Generate a new 32+ character random alphanumeric token.
2. Update **Draft Preview Secret Token** in **WordPress → Settings → Jamstack 502** and click **Save**.
3. Update `CMS_502_PREVIEW_SECRET` in **Netlify → Project configuration → Environment variables** and trigger a redeploy.

---

## 4. Troubleshooting Playbook

| Symptom | Root Cause | Resolution |
| :--- | :--- | :--- |
| **Site builds with sample posts instead of my WordPress posts** | `WP_GRAPHQL_URL` is unset or unreachable from Netlify’s build container (e.g., pointing to `localhost:8080`). | Expose WordPress at a public HTTPS URL (or Cloudflare Tunnel), set `WP_GRAPHQL_URL=https://<host>/graphql` in Netlify Env Vars, and redeploy. |
| **Clicking *Preview* in WordPress shows `401` or `403`** | `CMS_502_PREVIEW_SECRET` on Netlify does not match **Settings → Jamstack 502** in WordPress. | Copy the exact token from WordPress **Settings → Jamstack 502** into Netlify’s `CMS_502_PREVIEW_SECRET` variable and redeploy. |
| **Publishing in WordPress does not start a Netlify deploy** | Missing or invalid **Netlify Build Hook URL** in WordPress. | Copy a fresh hook from Netlify (**Continuous deployment → Build hooks**), paste into **Settings → Jamstack 502**, and click **⚡ Publish to Netlify** in the top bar to test (`HTTP 200`). |
| **Netlify Form submissions do not appear in Netlify UI** | Form detection was not enabled in the Netlify dashboard prior to deploy. | In Netlify UI go to **Forms → Enable form detection**, then trigger one fresh deploy so Netlify parses `dist/__forms.html`. |
| **`Cmd/Ctrl + K` search works in `npm run preview` but misses a custom page** | The custom page passed `pagefindIgnore={true}` to `BaseLayout.astro`, omitting `data-pagefind-body`. | Remove `pagefindIgnore={true}` on content pages that should appear in full-text search, then run `npm run build`. |
