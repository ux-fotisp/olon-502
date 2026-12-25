---
name: wlon-p2-repair-translate
description: >-
  Phase 2 of 3. Reads .agent/state/wlon-p1-audit.json, repairs structural tags
  and SEO metadata per [schema_rules], generates missing EL or EN translation
  without altering original source wording, and writes the candidate block to
  .agent/state/wlon-p2-candidate.json.
---

# Phase 2: Repair, SEO Metadata & Bilingual Translation

## Rules
- Never modify the Google Doc in this phase.
- **Source Text Lock:** Never rewrite, polish, or silently "fix" the author's original Greek or English literary text. Log suspected typos in `needs_confirmation[]` only.
- Operate strictly from `.agent/state/wlon-p1-audit.json`.
- Author is permanently hardcoded system-wide as `Φώτιος Παστράκης` (`el`) / `Fotios Pastrakis` (`en`); never include `[author_el]` or `[author_en]`.

## Numbered Steps
1. **Load Phase 1 State:** Read `.agent/state/wlon-p1-audit.json`. Abort if missing or malformed.
2. **Repair Structural Tags & Hygiene:**
   - Remove forbidden `[author_el]` / `[author_en]` tags.
   - Close unclosed tags and wrap any bare/untagged translation text in `[poem_en]...[/poem_en]`, `[publication_en]...[/publication_en]`, or `[about_me_en]...[/about_me_en]`.
   - Strip Heading/bold formatting from structural `[tags]` and strip inline links from titles.
   - Always link directly to the destination website — never allow `google.com/url?q=` redirect wrappers.
   - Move copy-paste artifacts or editorial notes into `[editorial_note]...[/editorial_note]` outside body tags.
3. **Resolve Slug & Required Metadata:**
   - If `[slug]` is missing or collides with `existing_slugs`, propose a unique lowercase ASCII kebab-case slug derived from the primary title and flag it under `needs_confirmation[]`.
   - Flag missing `[status]` or `[year]`, any `orphaned_stub`, any `duplicate_content_matches`, and any suspected source typos under `needs_confirmation[]`.
4. **Complete SEO & Taxonomy Metadata:**
   - Normalize `[tags]` to clean comma-space-separated bilingual (EL & EN) keywords.
   - Generate or tighten `[description_el]` and `[description_en]` so each is **strictly `<= 160` Unicode characters**; store exact character counts (`desc_el_chars`, `desc_en_chars`).
5. **Execute Bidirectional Translation (If `missing_language != "none"`):**
   - If Greek exists and English is missing: generate matching English title + body tags.
   - If English exists and Greek is missing: generate matching Greek title + body tags.
   - Preserve exact stanza breaks, lineation (for poems), punctuation rhythm, register, and philosophical/psychoanalytic nuance.
   - If both languages already exist: verify exact tag wrapping and stanza/paragraph alignment only — **do not alter original wording**.
6. **Write Handoff Artifact:** Save `audit_table_rows[]`, `needs_confirmation[]`, `corrected_entry_block` (plain Normal Text), `desc_el_chars`, and `desc_en_chars` to `.agent/state/wlon-p2-candidate.json`.
7. **Run Deterministic Checkpoint 2 Validator:**
   ```powershell
   node ./scripts/wlon-phases.mjs p2-validate
   ```

## Validation Checkpoint 2
- `node ./scripts/wlon-phases.mjs p2-validate` exits `0`.
- `corrected_entry_block` starts with `[entry]` and ends with `[/entry]` with zero unclosed tags and zero bare text.
- Zero `[author_el]` or `[author_en]` tags remain.
- `desc_el_chars <= 160` and `desc_en_chars <= 160` (verified programmatically, not estimated).
- Proposed `[slug]` is not in `existing_slugs` and matches `/^[a-z0-9-]+$/`.
- Original source-language body text matches Phase 1 verbatim (Source Text Lock).
