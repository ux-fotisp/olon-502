#!/usr/bin/env node
/**
 * Step 3 of `wlon-ingestion-agent` (Run ONLY after human confirmation of clarifications):
 * Emits validated `[entry]` blocks into `src/content/<type_plural>/<slug>.mdx`
 * with Zod-compliant YAML frontmatter (`authorEl: "Φώτιος Παστράκης"`, `authorEn: "Fotios Pastrakis"`),
 * preserves exact line breaks in poems, excludes `[editorial_note]` from rendered output,
 * and updates `content-manifest.lock.json`.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  AUTHOR_EL,
  AUTHOR_EN,
  checkMissingImmutablePublishedSlugs,
  collectionDirForType,
  exportGdocBuffers,
  extractEntryBlocks,
  parseAndAuditEntry,
  serializeEntryToMdx,
  SOURCE_DOC_TITLE,
} from './wlon-lib.mjs';

const repoRoot = process.cwd();
const args = process.argv.slice(2);
const allowBlankOptional = args.includes('--allow-blank-optional');
const overrideImmutable = args.includes('--override-immutable-slug');
const forceAll = args.includes('--all');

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
const publishedEntries = activeEntries.filter((e) => e.status === 'published');
const unpublishedEntries = activeEntries.filter((e) => e.status === 'unpublished');
const skippedDrafts = parsed.filter((e) => e.skippedDraft);
const immutabilityViolations = overrideImmutable
  ? []
  : checkMissingImmutablePublishedSlugs(parsed, lockManifest);
const publishedStatusViolations = parsed
  .filter(
    (entry) =>
      lockManifest.entries?.[entry.slug]?.status === 'published' &&
      entry.status !== 'published',
  )
  .map(
    (entry) =>
      `Published slug "${entry.slug}" changed from published to "${entry.status}". Removing public content requires a separately reviewed unpublish change.`,
  );

const totalBlocking =
  immutabilityViolations.length +
  publishedStatusViolations.length +
  activeEntries.reduce((acc, e) => acc + e.blockingIssues.length, 0);

if (totalBlocking > 0) {
  console.error('[WLON INGEST ABORTED] Blocking schema or immutability violations detected:');
  for (const v of immutabilityViolations) console.error(`  - ${v}`);
  for (const v of publishedStatusViolations) console.error(`  - ${v}`);
  for (const e of activeEntries) {
    for (const b of e.blockingIssues) console.error(`  - [${e.slug}] ${b}`);
  }
  process.exit(1);
}

const unconfirmedOptional = publishedEntries.filter((e) => e.optionalChecks.length > 0);
if (unconfirmedOptional.length > 0 && !allowBlankOptional) {
  console.error(
    '[WLON INGEST PAUSED] Entries contain blank optional fields requiring human confirmation (re-run with --allow-blank-optional once confirmed):',
  );
  for (const e of unconfirmedOptional) {
    for (const o of e.optionalChecks) console.error(`  - [${e.slug}] ${o}`);
  }
  process.exit(2);
}

const toEmit = forceAll
  ? publishedEntries
  : publishedEntries.filter((entry) => {
      const prev = lockManifest.entries?.[entry.slug];
      const relOut = path.join('src', 'content', collectionDirForType(entry.type), `${entry.slug}.mdx`);
      return !prev || prev.sha256 !== entry.hash || !fs.existsSync(path.join(repoRoot, relOut));
    });

if (toEmit.length === 0) {
  console.log(
    `No new or modified published [entry] blocks detected. Skipped unpublished entries: ${unpublishedEntries.length}; they remain in Google Drive and are not written to the public repository.`,
  );
  process.exit(0);
}

const nowIso = new Date().toISOString();
const nextLockEntries = { ...(lockManifest.entries || {}) };
const emittedSlugs = [];

for (const entry of toEmit) {
  const colDir = collectionDirForType(entry.type);
  const absDir = path.join(repoRoot, 'src', 'content', colDir);
  fs.mkdirSync(absDir, { recursive: true });

  const relFile = path.posix.join('src/content', colDir, `${entry.slug}.mdx`);
  const absFile = path.join(absDir, `${entry.slug}.mdx`);
  const mdxContent = serializeEntryToMdx(entry);
  fs.writeFileSync(absFile, mdxContent, 'utf8');

  nextLockEntries[entry.slug] = {
    type: entry.type,
    status: entry.status,
    year: entry.year,
    hasEnglishTranslation: entry.hasEnglishTranslation,
    filePath: relFile,
    sha256: entry.hash,
    immutableSlug: entry.status === 'published' || Boolean(nextLockEntries[entry.slug]?.immutableSlug),
    updatedAt: nowIso,
  };
  emittedSlugs.push(`${entry.slug} (${entry.type}, ${entry.status})`);
}

const updatedManifest = {
  schemaVersion: 1,
  sourceDocument: SOURCE_DOC_TITLE,
  author: {
    el: AUTHOR_EL,
    en: AUTHOR_EN,
  },
  lastSyncedAt: nowIso,
  entries: nextLockEntries,
};

fs.writeFileSync(lockPath, `${JSON.stringify(updatedManifest, null, 2)}\n`, 'utf8');

console.log(`Emitted ${emittedSlugs.length} MDX file(s):`);
for (const s of emittedSlugs) console.log(`  + ${s}`);
console.log(`Skipped draft_ignore blocks: ${skippedDrafts.length}`);
console.log(`Skipped unpublished entries: ${unpublishedEntries.length}`);
console.log(`Updated lockfile: content-manifest.lock.json`);
