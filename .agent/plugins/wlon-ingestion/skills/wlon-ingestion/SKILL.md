---
name: wlon-ingestion
description: >-
  Pulls from the Google Drive document "Wlon-Content — Ingestion-Ready", detects
  new or modified [entry]...[/entry] blocks against content-manifest.lock.json,
  audits schema tags, SEO metadata, and formatting hygiene, asks the human for
  clarifications before structuring, and emits validated bilingual MDX into the
  olon-502 Astro 5 Content Collections. Use whenever syncing, auditing, or
  ingesting poems, publications, or About Me content from Google Drive into
  olon-502 / wp-jamstack-cms-502.
---

# WLON Content Ingestion & Clarification Workflow (`olon-502`)

Follow this deterministic 3-step runbook whenever the user asks to check, audit, sync, or ingest content from **`"Wlon-Content — Ingestion-Ready"`** into **`olon-502`** (`wp-jamstack-cms-502`).

## Hard Rules
1. **Dynamic Source Resolution (Zero Hardcoded IDs):** Resolve `"Wlon-Content — Ingestion-Ready"` from `WLON_GDOC_ID` in `.env` or via `gdrive readonly search --name-exact "Wlon-Content — Ingestion-Ready" --json`. Never hardcode Google Doc IDs or secrets in tracked files.
2. **Permanent Hardcoded Author:** Author is permanently **`Φώτιος Παστράκης`** (`el`) / **`Fotios Pastrakis`** (`en`) across all `.mdx` frontmatter, Schema.org JSON-LD, search records, and UI colophons. Never include `[author_el]` or `[author_en]` in the Google Doc; flag them for removal if found.
3. **Never Guess Missing Metadata:** Never invent `[slug]`, `[year]`, `[status]`, `[tags]`, `[description_*]`, or English translations without asking the user first.
4. **Published Slug Immutability:** Never rename or delete a `[slug]` marked `published` in `content-manifest.lock.json` unless the human explicitly approves `--override-immutable-slug` (and always add a `301` redirect in `netlify.toml`).
5. **Docs Steward Compliance:** Obey `.agent/rules/docs-steward.md` — never add non-canonical `.md` files to `docs/` or the repository root.

## Step 1: Fetch & Detect Delta
Antigravity injects OAuth credentials into top-level `gdrive` shell invocations (not Node child subprocesses). Export both `.txt` and `.md` to scratch first, then invoke `scripts/wlon-fetch.mjs`:

```powershell
# 1. Resolve DOC_ID (from .env WLON_GDOC_ID or gdrive search)
$docJson = gdrive readonly search --name-exact "Wlon-Content — Ingestion-Ready" --json | ConvertFrom-Json
$docId = $docJson[0].id

# 2. Export plain text (exact lineation) and Markdown (formatting hygiene check)
gdrive readonly export $docId "$scratch\wlon.txt" --format txt
gdrive readonly export $docId "$scratch\wlon.md" --format md

# 3. Compute SHA-256 delta vs content-manifest.lock.json & run Strict Schema Audit
node ./scripts/wlon-fetch.mjs --from-txt "$scratch\wlon.txt" --from-md "$scratch\wlon.md"
```

- If `wlon-fetch.mjs` prints `No new or modified [entry] blocks detected` (exit code `0`), report that directly and stop.

## Step 2: Audit & Clarification Queue
If `wlon-fetch.mjs` exits with code `2` (blocking issues or unconfirmed optional/SEO checks):
- **STOP immediately.** Write zero `.mdx` files and do not mutate the Google Doc.
- Present a compact **Clarification Request** grouped per new/modified entry:
  - **Entry Preview:** First 2 lines + `[slug]` (or `MISSING_SLUG`).
  - **Blocking Issues:** Missing required tags (`[type]`, `[slug]`, `[status]`, content tags), `#` headings or `**` bolding on tags, inline links in titles, paired-tag mismatches (`[external_url]`/`[external_url_label]`, `[poem_title_en]`/`[poem_en]`, `[publication_title_en]`/`[publication_en]`), accidental mid-word prose breaks, or retired `[author_*]` tags.
  - **Optional & SEO Metadata Check:** Confirm whether blank `[year]`, `[tags]`, `[description_el]`, `[description_en]` should stay `null`/`[]` or use your SEO recommendations (`<= 160` chars descriptions, bilingual tags).
  - **Proposed Normalized Block:** Suggested `[entry]...[/entry]` header so the human can reply `approve` or override specific fields.

## Step 3: Emit, Sync Back & Verify (After Human Confirmation)
1. **Optional Google Doc Sync-Back:** If the human asked to write normalized tags back to `"Wlon-Content — Ingestion-Ready"`:
   - First back up the live Google Doc (`gdrive readonly export $docId "$scratch\backup.html" --format html` and `--format docx`).
   - Update in-place via `gdrive mutate update $docId "$scratch\updated.html" --mime-type "text/html"`, preserving `[draft_content]...[/draft_content]` (including any tables/drafts) 100% intact.
   - Re-export `$scratch\wlon.txt` and `$scratch\wlon.md` so lockfile hashes match the synced doc.
2. **Emit MDX & Update Lockfile:**
   ```powershell
   node ./scripts/wlon-ingest.mjs --from-txt "$scratch\wlon.txt" --from-md "$scratch\wlon.md" --allow-blank-optional
   ```
   - Emits `src/content/{about,poems,publications}/<slug>.mdx` with Zod-validated frontmatter (`type`, `slug`, `status`, `year`, `authorEl`, `authorEn`, `externalUrlLabel`, `externalUrl`, `tags`, `hasEnglishTranslation`, `titleEl`, `titleEn`, `descriptionEl`, `descriptionEn`).
   - `status: "unpublished"` entries remain archived in `src/content/` while `src/data/catalog.ts` excludes them from public pages, `/api/search-index.json`, Pagefind, RSS, and sitemap.
3. **Run Build & QA Gates:**
   ```powershell
   npx astro sync; npx tsc --noEmit; npm run verify; node ./scripts/run-qa-audit.mjs
   ```
4. **Report:** List ingested slugs, skipped `draft_ignore` / `unpublished` entries, Google Doc sync status, and build/QA results.
