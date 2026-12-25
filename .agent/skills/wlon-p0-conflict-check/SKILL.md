---
name: wlon-p0-conflict-check
description: >-
  Phase 0 pre-flight gate. Scans the local workspace, user-global agent folders,
  and GitHub remote branches/PRs for conflicting agents, skills, or workflows
  targeting "Wlon-Content — Ingestion-Ready" or olon-502 before Phase 1 runs.
---

# Phase 0: Local & GitHub Conflict Check

## Rules
- Strictly read-only. Never delete, disable, or merge conflicting files automatically.
- Must run and pass (`status: "CLEAR"`) before `wlon-p1-extract-audit` is invoked.

## Numbered Steps
1. Run the deterministic scanner:
   ```powershell
   node ./scripts/wlon-phases.mjs p0
   ```
   It inspects `.agent/`, `.agents/`, `.claude/`, `.cursor/`, root instruction files, `scripts/*wlon*`, user-global folders (`~/.gemini/config/skills`, `~/.gemini/config/plugins`, `~/.claude`, `~/.cursor`, `~/.codex`), `git fetch --all --prune`, all `origin/*` branches, and open PRs via `gh pr list`.
2. Excludes only the canonical pipeline set (`wlon-p0-conflict-check`, `wlon-p1-extract-audit`, `wlon-p2-repair-translate`, `wlon-p3-review-commit`, `wlon-latest-entry`, `scripts/wlon-*.mjs`, `src/lib/wlon-mdx.ts`, and `.agent/rules/docs-steward.md`).
3. Writes `.agent/state/wlon-p0-conflicts.json` with `status` (`"CLEAR"` | `"CONFLICT"` | `"REMOTE_UNREACHABLE"`), `local_matches[]`, `global_matches[]`, and `github_matches[]`.
4. **Enforce Gate:**
   - If `"CLEAR"` (exit `0`): proceed to Phase 1.
   - If `"CONFLICT"` or `"REMOTE_UNREACHABLE"` (exit `2`): **STOP**, output a conflict table (`Source | Path / Branch | Conflict Reason | Proposed Action`), and wait for explicit human resolution.

## Validation Checkpoint 0
- `.agent/state/wlon-p0-conflicts.json` is valid JSON with `"status": "CLEAR"`.
- Both local/global and GitHub scopes were evaluated (or remote failure is explicitly flagged).
- Phase 1 does not start if any unresolved conflict exists.
