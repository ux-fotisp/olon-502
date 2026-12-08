# BackEnd Organization & QA Audit Report — Olon 502 (`wp-jamstack-cms-502`)

**Audit Date:** 2026-12-08  
**Scope:** Headless WordPress BackEnd (`wordpress/`), Packaging/CLI Automation (`wordpress/scripts/*.ps1`, `bootstrap-wp.sh`), Security & Hardening (`cms-502-core`, `cms-502-headless`), and Live Runtime Integration (`WPGraphQL` ↔ Astro 5)  
**Overall Result:** **PASS (Local & Packaging Complete · 5 Defects Found & Fixed · Re-Verified at 100%)**  

---

## 1. Remaining BackEnd Work (Organized by Priority & Execution Gate)

All local headless backend code, Docker orchestration, WPGraphQL schema extensions, packaging archives, and QA/backup scripts are complete and verified (`BE-01` **Done**). Remaining BackEnd items are strictly **cloud provisioning, wiring, content authoring, and post-launch enhancements**:

| ID | Milestone | Priority | Task | Action Checklist & Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **BE-01** | `M1` | **P0** | **Local BackEnd Stack & `npm run wp:verify` Sign-Off** | **DONE (`2026-12-08`)** — All static, security, POSIX `.zip`, `npm run wp:verify`, XML-RPC `403`, strict CORS, link-normalization, live WP→Astro `npm run verify`, and backup/restore tests passed after all fixes. |
| **BE-02** | `M2` | **P0** | **Provision Near-Zero-Cost Cloud WordPress Host & Upload `.zip`s** | Choose Mode A (`\$0/mo` LocalWP/Docker + Cloudflare Tunnel), Mode B (`\$0/mo` Always-Free Oracle/Fly VPS), or Mode C (`~\$2.00–\$2.50/mo` shared PHP host on `cms.<yourdomain>`). Enforce **Post name** permalinks (`/%postname%/`), install **only free `WPGraphQL`**, upload fresh POSIX-clean `wordpress/dist-zips/cms-502-core.zip` & `cms-502-headless.zip`, assign `Home` & `About` under **Settings → Reading**, and confirm `/graphql` responds over HTTPS. |
| **BE-03** | `M3` | **P0** | **Wire Production `Settings → Jamstack 502` & Secrets** | Set **Jamstack Frontend URL** to live Netlify origin, paste Netlify's **WordPress 502 Publish** Build Hook URL, configure matching 32+ char **Draft Preview Secret Token** (`CMS_502_PREVIEW_SECRET`), and enable **Headless Public Redirect** (`redirect_public_frontend`) so logged-out visits `302`-redirect to Netlify while `/wp-admin` and `/graphql` remain reachable. |
| **BE-04** | `M3` | **P0** | **Author Real `v1.0` Literary Content & Capture Initial Snapshot** | Replace starter fixtures in `wp-admin` with launch **Home** (*Hero*, *What This Is*, *How It Started*, CTA, *Selected Reading*), **About** (`leadStatement`, artwork, `colophonNote`), intentional Category `accentToken`s, and launch **Posts** & **Poems** (with optional `.mp3`/`.m4a` audio). Capture first production snapshot via `npm run wp:backup`. |
| **BE-05** | Post-`v1.0` | **P2** | **Declarative Extra Writing Rooms & Scheduled Backups** | Extend `cms_502_extra_entities` filter (`class-cpt-poems.php`) for future writing rooms (*Fragments*, *Letters*), and automate off-site archiving of `npm run wp:backup` snapshots (`database.sql`, `content.wxr.xml`, `uploads.tar.gz`). |

---

## 2. QA Environment & Dependencies Provisioned

| Tool / Runtime | Version Verified | Source / Role |
| :--- | :--- | :--- |
| **Host PHP CLI** | `PHP 8.3.37 (cli)` (ZTS Visual C++ 2019 x64) | Installed via `winget install --id PHP.PHP.8.3` for host-side `php -l` linting |
| **Docker Engine & Compose** | `Docker 29.6.2` (`desktop-linux`), Compose `v5.3.1` | Started Docker Desktop Linux container engine for isolated WordPress stack tests |
| **Database Service (`db`)** | `mariadb:11.4` | Container `wp-jamstack-cms-502-db-1` (healthy healthcheck) |
| **WordPress Service (`wordpress`)** | `wordpress:6.7-php8.3-apache` (`PHP 8.3.20`) | Container `wp-jamstack-cms-502-wordpress-1` on `http://localhost:8080` |
| **WP-CLI Service (`wp-setup`)** | `wordpress:cli-php8.3` + `WPGraphQL 2.30.0` | Container `wp-jamstack-cms-502-wp-setup-1` (`Exited (0)`) |
| **Frontend Runtime Integration** | `Node v24.12.0` / `Astro 5` / `Pagefind v1.6.0` | Verified live `http://localhost:8080/graphql` build integration |

---

## 3. Defects Found & Remediated During QA Audit

| # | Component | Defect Identified During QA | Fix Applied & Verified |
| :-: | :--- | :--- | :--- |
| **1** | [`verify-graphql.ps1`](file:///C:/Users/fotis/Projects/wp-jamstack-cms-502/wordpress/scripts/verify-graphql.ps1) | Hardcoded stale default secret (`preview-secret-502-change-in-prod`) instead of `wordpress/.env`; `$ErrorActionPreference = "Stop"` caused PowerShell 5.1 `NativeCommandError` on Docker stderr; `find ... -name "*.php"` expanded unquoted globs inside container `sh -c`. | Auto-loads `CMS_502_PREVIEW_SECRET` from `wordpress/.env`; switched to `$ErrorActionPreference = "Continue"`; escaped `find ... -type f -name \*.php`. Re-tested via `npm run wp:verify` -> **PASS (`0` warnings)**. |
| **2** | [`bootstrap-wp.sh`](file:///C:/Users/fotis/Projects/wp-jamstack-cms-502/wordpress/scripts/bootstrap-wp.sh) | `wp plugin activate cms-502-core` generated a random 32-char `preview_secret` before step 5, causing `empty($existing["preview_secret"])` to skip `CMS_502_PREVIEW_SECRET` from `.env`, breaking `cms502DraftPreview` on fresh Docker boots. | Updated step 5 to explicitly sync non-empty `JAMSTACK_FRONTEND_URL`, `NETLIFY_BUILD_HOOK_URL`, and `CMS_502_PREVIEW_SECRET` env vars whenever supplied. Verified by re-running `wp-setup` + `npm run wp:verify`. |
| **3** | [`backup-content.ps1`](file:///C:/Users/fotis/Projects/wp-jamstack-cms-502/wordpress/scripts/backup-content.ps1) & [`restore-content.ps1`](file:///C:/Users/fotis/Projects/wp-jamstack-cms-502/wordpress/scripts/restore-content.ps1) | PowerShell 5.1 `>` writes UTF-16LE BOM files (unsafe for SQL/XML); `restore-content.ps1` copied `.sql` to `wordpress:/tmp` while `wp-setup` runs in a separate container; PowerShell 5.1 stripped empty `--entrypoint ""` args before `docker compose` (`no such service: wp`). | Switched exports to raw UTF-8 `cmd /c` redirection, SQL restore to STDIN pipe `wp db import -`, and container overrides to `--entrypoint=wp`. Verified via full backup + restore round-trip (`exit 0`). |
| **4** | [`class-studio-ux.php`](file:///C:/Users/fotis/Projects/wp-jamstack-cms-502/wordpress/plugins/cms-502-core/includes/class-studio-ux.php) | Live probe against `POST /xmlrpc.php` (`system.listMethods`) returned **HTTP 200** because WordPress `xmlrpc_enabled` only blocks authenticated methods, leaving amplification/pingback endpoints exposed. | Added `add_filter('xmlrpc_methods', '__return_empty_array')` and `block_xmlrpc_requests()` on `init` returning **HTTP 403**. Re-probed `/xmlrpc.php` -> **HTTP 403**. |
| **5** | [`class-netlify-sync.php`](file:///C:/Users/fotis/Projects/wp-jamstack-cms-502/wordpress/plugins/cms-502-core/includes/class-netlify-sync.php) | Untrusted third-party browser `Origin` requests to `/graphql` still received WPGraphQL's default `Access-Control-Allow-Origin: *` fallback. | Added `Vary: Origin`, preserved `home_url()` for same-origin WPGraphiQL alongside `$frontend_url` / `localhost:4321` / `127.0.0.1:4321`, and `unset` ACAO/ACAC headers for untrusted `Origin`s. Re-probed -> allowed returns exact origin; untrusted returns empty ACAO. |

---

## 4. Complete Backend QA Test Matrix (Post-Fix Results)

### 4.1 Static, Security & Packaging Checks

| Check | Target Scope | Result | Observed Evidence |
| :--- | :--- | :--- | :--- |
| **PHP 8.3 Syntax Lint** | All 8 plugin & theme `.php` files | **PASS (8/8)** | `php -l` (`8.3.37` host & `8.3.20` container): `No syntax errors detected` on all 8 files. |
| **PowerShell 5.1 AST Check** | All 6 `.ps1` scripts (`wordpress/scripts/`, `scripts/`) | **PASS (6/6)** | `[System.Management.Automation.Language.Parser]::ParseFile`: `errors=0` across every script. |
| **Config & Schema Validation** | `theme.json`, `docker-compose.yml` | **PASS (2/2)** | `ConvertFrom-Json` clean; `docker compose config --quiet` exited `0`. |
| **Security Guard & Input Audit** | All 8 PHP files under `wordpress/` | **PASS** | `ABSPATH` guard present in `8/8` files; nonces (`cms502_meta_nonce`, `cms502_cat_accent_nonce`, `cms502_manual_deploy`) + capability checks (`edit_post`, `manage_categories`, `manage_options`, `publish_posts`) enforced; `hash_equals()` used for `cms502DraftPreview`; `eval`/`exec` count = `0`. |
| **POSIX WordPress ZIP Audit** | `npm run wp:package` (`wordpress/dist-zips/*.zip`) | **PASS (2/2)** | Re-built post-fix: `cms-502-core.zip` (`6` entries, `25972 B`, `0` backslashes, `0` prefix errors) and `cms-502-headless.zip` (`5` entries, `5286 B`, `0` backslashes, `0` prefix errors). |

### 4.2 Live Docker WordPress & Full-Stack Integration Checks (`http://localhost:8080`)

| Check | Endpoint / Command | Result | Observed Evidence |
| :--- | :--- | :--- | :--- |
| **Docker Auto-Bootstrap (`wp-setup`)** | `bootstrap-wp.sh` | **PASS (`exit 0`)** | Idempotent rerun exited `0`; `WPGraphQL 2.30.0`, `cms-502-headless`, `cms-502-core` active; Home/About, 3 categories, starter Post & Poem seeded. |
| **WPGraphQL Schema & Preview (`npm run wp:verify`)** | `http://localhost:8080/graphql` | **PASS (`exit 0`)** | All 11 schema & seeded data checks + `cms502DraftPreview` invalid-token rejection & valid-token Poem payload passed. |
| **Headless Theme Root Status Card** | `GET http://localhost:8080/` | **PASS (`HTTP 200`)** | Returned `noindex, nofollow` status card confirming `WPGraphQL` active. |
| **XML-RPC Hardening Probe** | `POST http://localhost:8080/xmlrpc.php` (`system.listMethods`) | **PASS (`HTTP 403`)** | Rejected with status `403` after `class-studio-ux.php` hardening fix. |
| **Scoped GraphQL CORS Probe** | `POST http://localhost:8080/graphql` | **PASS** | `Origin: http://localhost:4321` -> `ACAO: http://localhost:4321`, `Vary: Origin`; `Origin: https://evil.example.com` -> `ACAO: ''`, `Vary: Origin`. |
| **Gutenberg Permalink Normalization** | Temp probe Post `ID=9` (deleted post-test) | **PASS** | `<a href="http://localhost:8080/poems/room-502-after-rain/">` normalized to `/poems/room-502-after-rain`, `<a href="http://localhost:8080/about/">` to `/about`, while `<img src=".../wp-content/uploads/test.jpg">` and `<a href=".../wp-content/uploads/notes.pdf">` stayed intact for media mirroring. |
| **Live WP → Astro 5 Full Build** | `npm run verify` (with live WordPress) | **PASS (`exit 0`)** | Built live WP entities with zero Seed fallback (`13` HTML files, Pagefind `3` pages / `126` words), `verify:netlify` passed, and all `14` HTTP production routes passed. |
| **Backup & Restore Round-Trip** | `npm run wp:backup` & `restore-content.ps1` | **PASS (`exit 0`)** | Exported valid UTF-8 `database.sql` (`79488 B`), `content.wxr.xml` (`19587 B`), `uploads.tar.gz` (`150 B`); restored via `restore-content.ps1` (`Success: Imported from 'STDIN'`); QA snapshot removed and `docker compose down` exited `0`. |

### 4.3 Scope Not Tested Locally (Deferred to Cloud Cutover `M3` / `QA-02`)

* **Live Netlify Build Hook Delivery:** No real `https://api.netlify.com/build_hooks/...` URL is configured in local `.env`; PHP `shutdown` dispatch + 15s cooldown lock verified statically and will be live-verified in `BE-03` / `QA-02`.
* **Headless Public Redirect (`redirect_public_frontend = 1`):** Intentionally kept `0` for local WordPress status/admin inspection; `302` redirect logic verified statically in `wordpress/themes/cms-502-headless/index.php`.
