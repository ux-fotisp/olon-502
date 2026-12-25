---
name: wlon-latest-entry
description: >-
  Orchestrates the 4-phase WLON Google Drive workflow (wlon-p0-conflict-check ->
  wlon-p1-extract-audit -> wlon-p2-repair-translate -> wlon-p3-review-commit)
  for auditing, repairing, translating, and updating the latest [entry] in
  "Wlon-Content — Ingestion-Ready". Use whenever the user asks to run
  wlon-latest-entry or check/audit the latest Wlon-Content entry.
---

# WLON Latest Entry Orchestrator

Execute these four skills strictly in order, checking every gate before advancing:

1. Read and execute `.agent/skills/wlon-p0-conflict-check/SKILL.md`. Halt if `.agent/state/wlon-p0-conflicts.json` does not have `"status": "CLEAR"`.
2. Read and execute `.agent/skills/wlon-p1-extract-audit/SKILL.md`. Verify Validation Checkpoint 1 (`.agent/state/wlon-p1-audit.json`).
3. Read and execute `.agent/skills/wlon-p2-repair-translate/SKILL.md`. Verify Validation Checkpoint 2 (`node ./scripts/wlon-phases.mjs p2-validate`).
4. Read and execute `.agent/skills/wlon-p3-review-commit/SKILL.md`. **Pause at Step 3 for explicit human approval** before running any Google Drive write call (`gdrive mutate update`), then execute Steps 4–5 and verify Validation Checkpoint 3.
