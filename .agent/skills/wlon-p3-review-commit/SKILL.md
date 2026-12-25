---
name: wlon-p3-review-commit
description: >-
  Phase 3 of 3. Presents the Phase 2 audit table, clarifications, and corrected
  [entry] block to the user. Only after explicit human approval does it patch
  "Wlon-Content — Ingestion-Ready" in Google Drive, verify the updated tail,
  and optionally ingest into olon-502.
---

# Phase 3: Human Gate, Doc Write-Back & Verification

## Rules
- **Hard Approval Gate:** Never call any Google Drive write tool (`gdrive mutate update`) until the user explicitly replies with approval (e.g., `"approve"` or `"apply"` with any overrides).
- Only touch the target latest `[entry]` range (and the `orphaned_stub` ONLY if the user explicitly confirms deletion). Never alter earlier entries or `[draft_content]`.

## Numbered Steps
1. **Load Phase 2 State:** Read `.agent/state/wlon-p2-candidate.json` (and `.agent/state/wlon-p1-audit.json`).
2. **Present Review Package to Human:** Output strictly three sections:
   - **Audit Table:** `Field / Rule | Current State | Status (PASS / FIXED / NEEDS CONFIRMATION) | Action Taken`
   - **Clarifications Needed:** Numbered list of items in `needs_confirmation[]` (orphaned stub deletion, slug collision resolution, duplicate draft supersession, `[status]`/`[year]` confirmation, suspected source typos).
   - **Corrected `[entry]` Block:** Full plain-text block + exact programmatic character counts for `[description_el]` and `[description_en]`.
3. **Wait for Human Sign-Off:** Pause execution. If the user provides edits or overrides, apply them to `.agent/state/wlon-p2-candidate.json`, re-run `node ./scripts/wlon-phases.mjs p2-validate`, and confirm before writing.
4. **Patch Google Doc (Post-Approval Only):**
   - Build the surgical HTML patch (preserving `[draft_content]` table & all earlier entries intact):
     ```powershell
     node ./scripts/wlon-phases.mjs p3-build-html --backup-html "$scratch\wlon.html" --out-html "$scratch\wlon_patched.html" [--remove-orphaned-stub]
     gdrive mutate update $docId "$scratch\wlon_patched.html" --mime-type "text/html"
     ```
   - All structural `[tags]` are emitted as plain `11pt Inter` Normal Text.
5. **Post-Write Verification & Optional Site Ingestion:**
   - Re-export `.txt` and `.md` via top-level `gdrive readonly export` and run:
     ```powershell
     node ./scripts/wlon-phases.mjs p3-verify --from-txt "$scratch\wlon_after.txt" --from-md "$scratch\wlon_after.md"
     ```
   - Unpublished entries must remain in Google Drive; `npm run wlon:ingest` writes only `published` entries, and `--all` does not bypass that boundary. Never manually copy unpublished content into public repository files.
   - If the user also wants the repo synced: run `npm run wlon:ingest -- --from-txt "$scratch\wlon_after.txt" --from-md "$scratch\wlon_after.md" --allow-blank-optional`, `npm run test:wlon`, `npm run verify`, and `node ./scripts/run-qa-audit.mjs`. Review the diff, create a branch, and open a pull request; do not push content changes directly to `main`. Deployment occurs only after the normal reviewed merge/deploy process.
   - The existing `choris-titlo.mdx` unpublished entry is a legacy tracked file. Do not delete it or rewrite Git history as part of routine ingestion; any remediation requires a separately approved decision.
   - Remove temporary `.agent/state/wlon-p1-audit.json` and `.agent/state/wlon-p2-candidate.json` once confirmed complete.

## Validation Checkpoint 3
- Explicit human approval is recorded in the session before any write call.
- `node ./scripts/wlon-phases.mjs p3-verify` exits `0` (re-read tail matches approved block verbatim, prior `existing_slugs` unchanged, `[draft_content]` preserved intact).
- All structural tags are plain Normal Text.
