#!/usr/bin/env node
/**
 * Step 1 & Step 2 of `wlon-ingestion-agent`:
 * Fetches `"Wlon-Content — Ingestion-Ready"` via authenticated `gdrive` CLI (or `--from-txt` / `--from-md`),
 * strips `[schema_rules]` & `[draft_content]`, computes SHA-256 deltas against `content-manifest.lock.json`,
 * and runs the Strict Schema Audit Checklist without writing `.mdx` files.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  checkMissingImmutablePublishedSlugs,
  exportGdocBuffers,
  extractEntryBlocks,
  parseAndAuditEntry,
  SOURCE_DOC_TITLE,
} from './wlon-lib.mjs';

const repoRoot = process.cwd();
const args = process.argv.slice(2);
const asJson = args.includes('--json');

function readArgValue(flag) {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
}

const fromTxt = readArgValue('--from-txt');
const fromMd = readArgValue('--from-md');

const lockPath = path.join(repoRoot, 'content-manifest.lock.json');
const lockManifest = fs.existsSync(lockPath)
  ? JSON.parse(fs.readFileSync(lockPath, 'utf8'))
  : { schemaVersion: 1, sourceDocument: SOURCE_DOC_TITLE, entries: {} };

const { txt, md } = fromTxt
  ? {
      txt: fs.readFileSync(path.resolve(fromTxt), 'utf8'),
      md: fromMd && fs.existsSync(path.resolve(fromMd)) ? fs.readFileSync(path.resolve(fromMd), 'utf8') : '',
    }
  : exportGdocBuffers(repoRoot);

const blocks = extractEntryBlocks(txt, md);
const seenSlugs = new Set();
const parsed = blocks.map((b) => parseAndAuditEntry(b, seenSlugs, lockManifest));

const activeEntries = parsed.filter((e) => !e.skippedDraft);
const skippedDrafts = parsed.filter((e) => e.skippedDraft);
const immutabilityViolations = checkMissingImmutablePublishedSlugs(parsed, lockManifest);

const changedEntries = activeEntries.filter((entry) => {
  const prev = lockManifest.entries?.[entry.slug];
  return !prev || prev.sha256 !== entry.hash;
});

if (changedEntries.length === 0 && immutabilityViolations.length === 0) {
  if (asJson) {
    console.log(
      JSON.stringify(
        {
          changedCount: 0,
          totalEntries: activeEntries.length,
          skippedDrafts: skippedDrafts.length,
          message: 'No new or modified [entry] blocks detected',
        },
        null,
        2,
      ),
    );
  } else {
    console.log('No new or modified [entry] blocks detected');
  }
  process.exit(0);
}

const entriesNeedingClarification = changedEntries.filter(
  (e) => e.blockingIssues.length > 0 || e.optionalChecks.length > 0,
);

const report = {
  sourceDocument: SOURCE_DOC_TITLE,
  totalEntries: activeEntries.length,
  changedCount: changedEntries.length,
  skippedDraftsCount: skippedDrafts.length,
  immutabilityViolations,
  blockingCount:
    immutabilityViolations.length +
    changedEntries.reduce((acc, e) => acc + e.blockingIssues.length, 0),
  optionalCheckCount: changedEntries.reduce((acc, e) => acc + e.optionalChecks.length, 0),
  changedEntries: changedEntries.map((e) => ({
    slug: e.slug,
    type: e.type,
    status: e.status,
    year: e.year,
    hasEnglishTranslation: e.hasEnglishTranslation,
    sha256: e.hash,
    isNew: !lockManifest.entries?.[e.slug],
    previewLines: e.previewLines,
    blockingIssues: e.blockingIssues,
    optionalChecks: e.optionalChecks,
    hygieneNotes: e.hygieneNotes,
  })),
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`=== WLON Ingestion Delta & Audit (${SOURCE_DOC_TITLE}) ===`);
  console.log(
    `Detected ${changedEntries.length} new/modified [entry] block(s) out of ${activeEntries.length} active (${skippedDrafts.length} draft_ignore skipped).`,
  );
  if (immutabilityViolations.length > 0) {
    console.error('\n[BLOCKING — IMMUTABILITY]');
    for (const v of immutabilityViolations) console.error(`  - ${v}`);
  }
  for (const e of changedEntries) {
    const tag = !lockManifest.entries?.[e.slug] ? 'NEW' : 'MODIFIED';
    console.log(`\n• [${tag}] ${e.slug} (${e.type} · ${e.status} · EN=${e.hasEnglishTranslation})`);
    console.log(`  Preview: ${e.previewLines.join(' / ')}`);
    if (e.blockingIssues.length > 0) {
      console.log(`  Blocking Issues:`);
      for (const b of e.blockingIssues) console.log(`    [!] ${b}`);
    }
    if (e.optionalChecks.length > 0) {
      console.log(`  Optional Metadata Checks:`);
      for (const o of e.optionalChecks) console.log(`    [?] ${o}`);
    }
    if (e.hygieneNotes.length > 0) {
      for (const n of e.hygieneNotes) console.log(`    [i] ${n}`);
    }
  }
}

if (report.blockingCount > 0 || entriesNeedingClarification.length > 0) {
  process.exitCode = 2;
}
