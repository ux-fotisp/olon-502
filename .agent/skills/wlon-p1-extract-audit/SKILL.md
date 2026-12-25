---
name: wlon-p1-extract-audit
description: >-
  Phase 1 of 3. Reads "Wlon-Content — Ingestion-Ready" from Google Drive,
  parses live [schema_rules], indexes all prior [slug] values, isolates the
  latest [entry] block (flagging unclosed stubs), and writes a read-only audit
  report to .agent/state/wlon-p1-audit.json.
---

# Phase 1: Extract, Index & Audit

## Rules
- Strictly read-only. Never modify the Google Doc or generate translations in this phase.
- Never hardcode Google Doc IDs; resolve `"Wlon-Content — Ingestion-Ready"` dynamically via `gdrive readonly search --name-exact "Wlon-Content — Ingestion-Ready" --json` or `WLON_GDOC_ID` from `.env`.
- Antigravity injects OAuth credentials into top-level `gdrive` shell commands only (not Node child subprocesses). Always export `.txt`, `.md`, and `.html` via top-level `gdrive readonly export` first.

## Numbered Steps
1. **Export Full Document:**
   ```powershell
   $docId = (gdrive readonly search --name-exact "Wlon-Content — Ingestion-Ready" --json | ConvertFrom-Json)[0].id
   gdrive readonly export $docId "$scratch\wlon.txt" --format txt
   gdrive readonly export $docId "$scratch\wlon.md" --format md
   gdrive readonly export $docId "$scratch\wlon.html" --format html
   ```
2. **Run Deterministic Extractor & Auditor:**
   ```powershell
   node ./scripts/wlon-phases.mjs p1 --from-txt "$scratch\wlon.txt" --from-md "$scratch\wlon.md" --from-html "$scratch\wlon.html"
   ```
   The script:
   - Extracts `[schema_rules]...[/schema_rules]` verbatim.
   - Strips `[draft_content]...[/draft_content]` and `[status]draft_ignore[/status]` blocks.
   - Populates `existing_slugs[]` from all preceding closed `[entry]...[/entry]` blocks.
   - Isolates the bottom-most `[entry]` block as `latest_entry_text` and captures any unclosed/orphaned stub right above it separately under `orphaned_stub` (never merging it).
   - Audits tag balance, bare/unwrapped text, forbidden `[author_el]`/`[author_en]` tags, required tags, SEO metadata (`<= 160` Unicode codepoint length), formatting hygiene (Heading/bold styles on `[tags]`, inline links in titles), suspected source typos, duplicate content matches, and `has_el` / `has_en` / `missing_language`.
   - Writes `.agent/state/wlon-p1-audit.json`.

## Validation Checkpoint 1
- `.agent/state/wlon-p1-audit.json` exists and is valid JSON.
- `schema_rules_text` is non-empty and `existing_slugs` covers all prior non-draft entries.
- Zero edits were made to Google Drive.
- **Stop immediately** if the document cannot be fetched or contains zero `[entry]` blocks.
