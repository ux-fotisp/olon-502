---
description: Pre-flight conflict check, then audit, repair, translate, and update the latest [entry] in "Wlon-Content — Ingestion-Ready".
---

1. Execute skill `wlon-p0-conflict-check`. Halt if `status != "CLEAR"`.
2. Execute skill `wlon-p1-extract-audit`. Verify Validation Checkpoint 1 before continuing.
3. Execute skill `wlon-p2-repair-translate`. Verify Validation Checkpoint 2 before continuing.
4. Execute skill `wlon-p3-review-commit`. Pause at Step 3 for explicit human approval, then execute Steps 4–5 and verify Validation Checkpoint 3.
