#!/usr/bin/env node
/**
 * Deterministic validator & handoff helper for the 4-phase WLON pipeline:
 *   - p0            : Local, global, and GitHub conflict check -> .agent/state/wlon-p0-conflicts.json
 *   - p1            : Read-only extract, slug index, tail/orphaned-stub audit -> .agent/state/wlon-p1-audit.json
 *   - p2-validate   : Verify .agent/state/wlon-p2-candidate.json (Checkpoint 2: tags, <=160 chars, slug, Source Text Lock)
 *   - p3-build-html : Surgically patch tail [entry] (and optional orphaned stub) in exported Google Doc HTML
 *   - p3-verify     : Verify post-write Google Doc export matches approved candidate & preserved prior entries
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ALLOWED_STATUSES,
  ALLOWED_TYPES,
  AUTHOR_EL,
  AUTHOR_EN,
  KNOWN_STRUCTURAL_TAGS,
  isWlonScopeSignal,
  normalizeNewlines,
  SLUG_REGEX,
  SOURCE_DOC_TITLE,
  stripExcludedRegions,
  unwrapGoogleRedirectUrls,
  WLON_SCOPE_KEYWORD_REGEX,
} from './wlon-lib.mjs';

const repoRoot = process.cwd();
const stateDir = path.join(repoRoot, '.agent', 'state');

const CANONICAL_REPO_PATHS = new Set([
  'AGENTS.md',
  '.agent/rules/docs-steward.md',
  '.agent/rules/interaction-motion-lock.md',
  '.agent/skills/astrolabe-motion-blueprints/SKILL.md',
  '.agent/skills/wlon-p0-conflict-check/SKILL.md',
  '.agent/skills/wlon-p1-extract-audit/SKILL.md',
  '.agent/skills/wlon-p2-repair-translate/SKILL.md',
  '.agent/skills/wlon-p3-review-commit/SKILL.md',
  '.agent/skills/wlon-latest-entry/SKILL.md',
  '.agent/workflows/wlon-latest-entry.md',
  'scripts/wlon-lib.mjs',
  'scripts/wlon-fetch.mjs',
  'scripts/wlon-ingest.mjs',
  'scripts/wlon-ingest.test.mjs',
  'scripts/wlon-phases.mjs',
  'scripts/wlon-phases.test.mjs',
  'src/lib/wlon-mdx.ts',
]);

const PATH_NAME_REGEX = /(agent|skill|workflow|wlon|olon|ingest|document-auditor)/i;

function readArgValue(args, flag) {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
}

function ensureStateDir() {
  fs.mkdirSync(stateDir, { recursive: true });
}

function toPosixRel(absPath) {
  return path.relative(repoRoot, absPath).replace(/\\/g, '/');
}

function walkFilesRecursive(dir, maxDepth = 5, curDepth = 0) {
  const results = [];
  if (!fs.existsSync(dir) || curDepth > maxDepth) return results;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFilesRecursive(full, maxDepth, curDepth + 1));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function matchKeywordsInFile(filePath) {
  try {
    const text = fs.readFileSync(filePath, 'utf8');
    const re = new RegExp(WLON_SCOPE_KEYWORD_REGEX.source, 'gi');
    const found = new Set();
    let m;
    while ((m = re.exec(text)) !== null) {
      found.add(m[0]);
    }
    return Array.from(found);
  } catch {
    return [];
  }
}

function unescapeGoogleMarkdown(md) {
  return md
    .replace(/[ \t]+$/gm, '')
    .replace(/\\([[\]_*|!#-])/g, '$1')
    .replace(/https\\:\/\//g, 'https://')
    .replace(/http\\:\/\//g, 'http://')
    .replace(/www\\\./g, 'www.');
}

function extractTagValue(source, tagName) {
  const re = new RegExp(`\\[${tagName}\\]([\\s\\S]*?)\\[\\/${tagName}\\]`);
  const m = re.exec(source);
  if (!m) return { present: false, value: '' };
  return { present: true, value: m[1].trim() };
}

function unicodeLen(str) {
  return [...(str ?? '')].length;
}

function normalizePoemLines(text) {
  return normalizeNewlines(text ?? '')
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

function extractSchemaRules(rawTxt) {
  const norm = normalizeNewlines(rawTxt);
  const m = /\[schema_rules\]([\s\S]*?)\[\/schema_rules\]/.exec(norm);
  return m ? `[schema_rules]\n${m[1].trim()}\n[/schema_rules]` : '';
}

function isolateTailAndPriorBlocks(txtRaw, mdRaw) {
  const strippedTxt = stripExcludedRegions(txtRaw);
  const strippedMd = mdRaw ? stripExcludedRegions(mdRaw) : '';

  const lastEntryIdx = strippedTxt.lastIndexOf('[entry]');
  if (lastEntryIdx === -1) {
    return { error: 'Document contains zero [entry] blocks.' };
  }

  const beforeTailTxt = strippedTxt.slice(0, lastEntryIdx);
  const latestEntryTxt = strippedTxt.slice(lastEntryIdx).trim();

  // Extract all properly closed [entry]...[/entry] blocks BEFORE the bottom-most [entry]
  const priorRegex = /\[entry\]([\s\S]*?)\[\/entry\]/g;
  const existingSlugs = [];
  const priorEntries = [];
  let lastPriorEnd = 0;
  let m;
  while ((m = priorRegex.exec(beforeTailTxt)) !== null) {
    const blockBody = m[1];
    const status = extractTagValue(blockBody, 'status').value;
    const slug = extractTagValue(blockBody, 'slug').value;
    const type = extractTagValue(blockBody, 'type').value;
    lastPriorEnd = priorRegex.lastIndex;
    if (status === 'draft_ignore') continue;
    if (slug) {
      existingSlugs.push(slug);
    }
    priorEntries.push({
      slug: slug || null,
      type: type || null,
      status: status || null,
    });
  }

  // Anything non-whitespace left between the last closed [/entry] and the bottom-most [entry] is an orphaned stub
  const betweenRaw = beforeTailTxt.slice(lastPriorEnd).trim();
  const orphanedStub = betweenRaw
    ? {
        present: true,
        raw_text: betweenRaw,
        detected_slug: extractTagValue(betweenRaw, 'slug').value || null,
        detected_type: extractTagValue(betweenRaw, 'type').value || null,
      }
    : {
        present: false,
        raw_text: '',
        detected_slug: null,
        detected_type: null,
      };

  // Isolate matching bottom-most \[entry\] block from Markdown export (for style/heading/link checks)
  let latestEntryMd = '';
  if (strippedMd) {
    const mdOpenMatches = [...strippedMd.matchAll(/\\?\[entry\\?\]/g)];
    if (mdOpenMatches.length > 0) {
      const lastMdOpen = mdOpenMatches[mdOpenMatches.length - 1];
      latestEntryMd = strippedMd.slice(lastMdOpen.index).trim();
    }
  }

  return {
    strippedTxt,
    latestEntryTxt,
    latestEntryMd,
    existingSlugs,
    priorEntries,
    orphanedStub,
  };
}

function checkTagBalanceAndBareText(entryText) {
  const issues = [];
  const openCloseRe = /\[(\/?)([a-z_]+)\]/g;
  const stack = [];
  let cursor = 0;
  const bareFragments = [];
  let m;

  while ((m = openCloseRe.exec(entryText)) !== null) {
    const isClose = m[1] === '/';
    const tag = m[2];
    if (!KNOWN_STRUCTURAL_TAGS.has(tag)) continue;

    if (stack.length === 1 && stack[0] === 'entry') {
      const between = entryText.slice(cursor, m.index).trim();
      if (between) {
        bareFragments.push(between.slice(0, 120));
      }
    }

    if (!isClose) {
      stack.push(tag);
    } else {
      const last = stack.pop();
      if (last !== tag) {
        issues.push(`Mismatched or unexpected closing tag [/${tag}] (expected [/${last || 'NONE'}]).`);
      }
    }
    cursor = openCloseRe.lastIndex;
  }

  if (stack.length > 0) {
    issues.push(`Unclosed tag(s) in latest entry: ${stack.map((t) => `[${t}]`).join(', ')}.`);
  }

  // Trailing text after [/entry]
  const trailing = entryText.slice(cursor).trim();
  if (trailing) {
    bareFragments.push(`Trailing after [/entry]: ${trailing.slice(0, 120)}`);
  }

  return { issues, bareFragments };
}

function detectSuspectedTypos(text, label) {
  const notes = [];
  const lines = normalizeNewlines(text || '').split('\n');
  lines.forEach((line, idx) => {
    const ln = idx + 1;
    // Specific common Greek typos / missing stress / spacing artifacts worth flagging for human confirmation (never auto-edit!)
    if (/\bστη\s+ψηφιακό\b/i.test(line)) {
      notes.push(`${label} L${ln}: suspected gender agreement typo "στη ψηφιακό" (confirm if intentional vs "στο ψηφιακό").`);
    }
    if (/\bπορνη\b/.test(line)) {
      notes.push(`${label} L${ln}: unaccented "πορνη" (confirm if intentional vs "πόρνη").`);
    }
    if (/\bαφ\s+υψηλού\b/i.test(line)) {
      notes.push(`${label} L${ln}: spacing/elision "αφ υψηλού" (confirm if intentional vs "αφ' υψηλού").`);
    }
  });
  return notes;
}

// ============================================================================
// Subcommand: p0 (Phase 0 Pre-Flight Conflict Check)
// ============================================================================
function runP0() {
  ensureStateDir();
  const localMatches = [];
  const globalMatches = [];
  const githubMatches = [];

  // 1. Scan local repo agent/skill/rule/workflow/script paths
  const localRoots = ['.agent', '.agents', '.claude', '.cursor'];
  const candidateFiles = new Set();
  for (const rel of localRoots) {
    const abs = path.join(repoRoot, rel);
    for (const f of walkFilesRecursive(abs, 6)) {
      const relPosix = toPosixRel(f);
      if (relPosix.startsWith('.agent/state/')) continue;
      candidateFiles.add(f);
    }
  }
  for (const rootFile of ['AGENTS.md', 'GEMINI.md', 'CLAUDE.md']) {
    const full = path.join(repoRoot, rootFile);
    if (fs.existsSync(full)) candidateFiles.add(full);
  }
  const scriptsDir = path.join(repoRoot, 'scripts');
  if (fs.existsSync(scriptsDir)) {
    for (const f of fs.readdirSync(scriptsDir)) {
      if (PATH_NAME_REGEX.test(f)) {
        candidateFiles.add(path.join(scriptsDir, f));
      }
    }
  }

  for (const absFile of candidateFiles) {
    const relPosix = toPosixRel(absFile);
    if (CANONICAL_REPO_PATHS.has(relPosix)) continue;
    const kw = matchKeywordsInFile(absFile);
    if (kw.length > 0 || PATH_NAME_REGEX.test(relPosix)) {
      localMatches.push({
        source: 'Local Repo',
        path: relPosix,
        matchedKeywords: kw,
        conflictReason: `Non-canonical agent/skill/script file overlapping WLON scope.`,
        proposedAction: 'Archive / Disable / Merge into canonical wlon-p0..p3 skills',
      });
    }
  }

  // Check git status --short for untracked/uncommitted non-canonical agent files
  let gitStatusShort = '';
  try {
    gitStatusShort = execFileSync('git', ['status', '--short'], {
      cwd: repoRoot,
      encoding: 'utf8',
    }).trim();
  } catch {
    gitStatusShort = '';
  }

  // 2. Scan user-global skill & plugin directories
  const home = os.homedir();
  const globalRoots = [
    path.join(home, '.gemini', 'config', 'skills'),
    path.join(home, '.gemini', 'config', 'plugins'),
    path.join(home, '.claude'),
    path.join(home, '.cursor'),
    path.join(home, '.codex'),
  ];
  for (const gr of globalRoots) {
    if (!fs.existsSync(gr)) continue;
    for (const absFile of walkFilesRecursive(gr, 4)) {
      const lower = absFile.toLowerCase();
      if (
        lower.includes('history') ||
        lower.includes('cache') ||
        lower.includes('logs') ||
        lower.includes('telemetry') ||
        lower.includes('projects')
      ) {
        continue;
      }
      const ext = path.extname(absFile).toLowerCase();
      if (!['.md', '.mdc', '.json', '.toml', '.yaml', '.yml'].includes(ext)) continue;
      const isNameHit = /wlon|olon|document-auditor/i.test(absFile);
      const kw = matchKeywordsInFile(absFile);
      if (isNameHit || kw.length > 0) {
        globalMatches.push({
          source: 'User-Global Config',
          path: absFile.replace(/\\/g, '/'),
          matchedKeywords: kw,
          conflictReason: 'Global skill/plugin overlaps "Wlon-Content" or olon-502 ingestion scope.',
          proposedAction: 'Disable or remove before running Phase 1',
        });
      }
    }
  }

  // 3. GitHub remote fetch, branches & open PRs
  let gitFetchExitCode = 0;
  let remoteUnreachable = false;
  let remoteError = null;
  const remoteBranchesChecked = [];
  let openPullRequests = [];

  try {
    execFileSync('git', ['fetch', '--all', '--prune'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    gitFetchExitCode = err?.status ?? 1;
    remoteUnreachable = true;
    remoteError = String(err?.stderr || err?.message || err).trim();
  }

  if (!remoteUnreachable) {
    try {
      const rawRefs = execFileSync(
        'git',
        ['for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin'],
        { cwd: repoRoot, encoding: 'utf8' },
      );
      const branches = rawRefs
        .split(/\r?\n/)
        .map((b) => b.trim())
        .filter((b) => b && b !== 'origin' && b !== 'origin/HEAD');

      for (const b of branches) {
        remoteBranchesChecked.push(b);
        const treeOut = execFileSync('git', ['ls-tree', '-r', '--name-only', b], {
          cwd: repoRoot,
          encoding: 'utf8',
        });
        for (const file of treeOut.split(/\r?\n/).filter(Boolean)) {
          if (CANONICAL_REPO_PATHS.has(file)) continue;
          const isInstructionPath =
            PATH_NAME_REGEX.test(file) &&
            (file.startsWith('.agent') ||
              file.startsWith('.claude') ||
              file.startsWith('.cursor') ||
              file.startsWith('.github') ||
              /SKILL\.md$|AGENTS\.md$|wlon/i.test(file));
          if (!isInstructionPath) continue;

          const content = isWlonScopeSignal(file)
            ? ''
            : execFileSync('git', ['show', `${b}:${file}`], {
                cwd: repoRoot,
                encoding: 'utf8',
                maxBuffer: 4 * 1024 * 1024,
              });
          if (isWlonScopeSignal(file, content)) {
            githubMatches.push({
              source: 'GitHub Remote Branch',
              branch: b,
              path: file,
              conflictReason: 'Non-canonical agent/skill/workflow file on remote branch.',
              proposedAction: 'Archive / Disable / Merge into canonical wlon-p0..p3 set',
            });
          }
        }
      }
    } catch (err) {
      remoteUnreachable = true;
      remoteError = String(err?.message || err);
    }

    // Optional open PR check via gh CLI
    try {
      const prOut = execFileSync(
        'gh',
        ['pr', 'list', '--state', 'open', '--json', 'number,title,headRefName,files'],
        { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      );
      const prs = JSON.parse(prOut || '[]');
      openPullRequests = Array.isArray(prs) ? prs : [];
      for (const pr of openPullRequests) {
        const candidatePaths = (pr.files || [])
          .map((f) => f.path)
          .filter((p) => p && PATH_NAME_REGEX.test(p));
        if (candidatePaths.length === 0) continue;

        let diff = '';
        try {
          diff = execFileSync('gh', ['pr', 'diff', String(pr.number)], {
            cwd: repoRoot,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
            maxBuffer: 8 * 1024 * 1024,
          });
        } catch {
          // Explicitly WLON-scoped paths are still detected if diff retrieval fails.
        }

        const touching = candidatePaths.filter((p) => isWlonScopeSignal(p));
        if (touching.length > 0 || isWlonScopeSignal('', diff)) {
          githubMatches.push({
            source: 'GitHub Open PR',
            branch: pr.headRefName || `PR#${pr.number}`,
            path: touching.length > 0 ? touching.join(', ') : 'WLON-scoped content in PR diff',
            conflictReason: `Open PR #${pr.number} (${pr.title}) modifies agent/WLON files.`,
            proposedAction: 'Review/merge or close before Phase 1',
          });
        }
      }
    } catch {
      // gh CLI optional / unavailable
    }
  }

  const hasConflict = localMatches.length > 0 || globalMatches.length > 0 || githubMatches.length > 0;
  const status = remoteUnreachable ? 'REMOTE_UNREACHABLE' : hasConflict ? 'CONFLICT' : 'CLEAR';

  const report = {
    schemaVersion: 1,
    evaluatedAt: new Date().toISOString(),
    repository: repoRoot.replace(/\\/g, '/'),
    status,
    gitFetchExitCode,
    remoteError,
    remoteBranchesChecked,
    openPullRequestsCount: openPullRequests.length,
    gitStatusShort: gitStatusShort ? gitStatusShort.split(/\r?\n/) : [],
    canonicalSet: Array.from(CANONICAL_REPO_PATHS),
    local_matches: localMatches,
    global_matches: globalMatches,
    github_matches: githubMatches,
    externalNote:
      'External chat-only custom skills (e.g., document-auditor-poetry-wlon outside disk/GitHub) cannot be probed automatically; keep them disabled or read-only.',
  };

  const outPath = path.join(stateDir, 'wlon-p0-conflicts.json');
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  console.log(`Phase 0 Status: ${status}`);
  console.log(`  Report: .agent/state/wlon-p0-conflicts.json`);
  console.log(
    `  Matches -> local: ${localMatches.length}, global: ${globalMatches.length}, github: ${githubMatches.length}`,
  );
  console.log(`  Remote branches checked: ${remoteBranchesChecked.join(', ') || 'none'}`);
  if (remoteError) console.error(`  Remote error: ${remoteError}`);
  if (status !== 'CLEAR') process.exitCode = 2;
}

// ============================================================================
// Subcommand: p1 (Phase 1 Extract, Index & Audit — Read-Only)
// ============================================================================
function runP1(args) {
  ensureStateDir();
  const fromTxt = readArgValue(args, '--from-txt');
  const fromMd = readArgValue(args, '--from-md');
  const fromHtml = readArgValue(args, '--from-html');

  if (!fromTxt || !fs.existsSync(fromTxt)) {
    throw new Error('Usage: node ./scripts/wlon-phases.mjs p1 --from-txt <path> --from-md <path> [--from-html <path>]');
  }

  const txtRaw = fs.readFileSync(path.resolve(fromTxt), 'utf8');
  const mdRaw = fromMd && fs.existsSync(fromMd) ? fs.readFileSync(path.resolve(fromMd), 'utf8') : '';

  const schemaRulesText = extractSchemaRules(txtRaw);
  if (!schemaRulesText) {
    throw new Error('Validation Checkpoint 1 failed: [schema_rules]...[/schema_rules] block is missing or empty.');
  }

  const isolated = isolateTailAndPriorBlocks(txtRaw, mdRaw);
  if (isolated.error) {
    throw new Error(`Validation Checkpoint 1 failed: ${isolated.error}`);
  }

  const { latestEntryTxt, latestEntryMd, existingSlugs, priorEntries, orphanedStub } = isolated;
  const mdUnescaped = latestEntryMd ? unescapeGoogleMarkdown(latestEntryMd) : latestEntryTxt;

  const type = extractTagValue(latestEntryTxt, 'type').value;
  const slug = extractTagValue(latestEntryTxt, 'slug').value;
  const status = extractTagValue(latestEntryTxt, 'status').value;
  const year = extractTagValue(latestEntryTxt, 'year').value;
  const tagsRaw = extractTagValue(latestEntryTxt, 'tags').value;
  const extLabel = extractTagValue(latestEntryTxt, 'external_url_label').value;
  const extUrl = extractTagValue(latestEntryTxt, 'external_url').value;
  const descEl = extractTagValue(latestEntryTxt, 'description_el').value;
  const descEn = extractTagValue(latestEntryTxt, 'description_en').value;
  const editorialNote = extractTagValue(latestEntryTxt, 'editorial_note').value;

  const hasAuthorEl = /\[author_el\]/i.test(latestEntryTxt);
  const hasAuthorEn = /\[author_en\]/i.test(latestEntryTxt);

  // Extract type-specific bilingual content
  let titleEl = '';
  let titleEn = '';
  let bodyEl = '';
  let bodyEn = '';

  if (type === 'poem') {
    titleEl = extractTagValue(latestEntryTxt, 'poem_title').value;
    bodyEl = extractTagValue(latestEntryTxt, 'poem').value;
    titleEn = extractTagValue(latestEntryTxt, 'poem_title_en').value;
    bodyEn = extractTagValue(latestEntryTxt, 'poem_en').value;
  } else if (type === 'publication') {
    titleEl = extractTagValue(latestEntryTxt, 'publication_title').value;
    bodyEl = extractTagValue(mdUnescaped, 'publication').value || extractTagValue(latestEntryTxt, 'publication').value;
    titleEn = extractTagValue(latestEntryTxt, 'publication_title_en').value;
    bodyEn = extractTagValue(mdUnescaped, 'publication_en').value || extractTagValue(latestEntryTxt, 'publication_en').value;
  } else if (type === 'about') {
    titleEl = extractTagValue(latestEntryTxt, 'about_me_title_el').value;
    bodyEl = extractTagValue(mdUnescaped, 'about_me_el').value || extractTagValue(latestEntryTxt, 'about_me_el').value;
    titleEn = extractTagValue(latestEntryTxt, 'about_me_title_en').value;
    bodyEn = extractTagValue(mdUnescaped, 'about_me_en').value || extractTagValue(latestEntryTxt, 'about_me_en').value;
  }

  const hasEl = Boolean(bodyEl);
  const hasEn = Boolean(bodyEn);
  const missingLanguage = hasEl && hasEn ? 'none' : hasEl ? 'en' : hasEn ? 'el' : 'both';

  const findings = [];
  const tagAudit = checkTagBalanceAndBareText(latestEntryTxt);
  for (const issue of tagAudit.issues) findings.push({ severity: 'BLOCKING', field: 'tags_structure', message: issue });
  for (const bare of tagAudit.bareFragments) {
    findings.push({ severity: 'BLOCKING', field: 'bare_text', message: `Bare/unwrapped text inside [entry]: "${bare}"` });
  }
  if (orphanedStub.present) {
    findings.push({
      severity: 'BLOCKING',
      field: 'orphaned_stub',
      message: `Unclosed orphaned [entry] stub immediately above latest entry (detected slug: "${orphanedStub.detected_slug || 'UNKNOWN'}").`,
    });
  }
  if (hasAuthorEl || hasAuthorEn) {
    findings.push({
      severity: 'BLOCKING',
      field: 'author',
      message: `Forbidden [author_el]/[author_en] tag(s) found — author is permanently hardcoded to ${AUTHOR_EL} / ${AUTHOR_EN}.`,
    });
  }
  if (!ALLOWED_TYPES.has(type)) {
    findings.push({ severity: 'BLOCKING', field: 'type', message: `Invalid or missing [type]: "${type || 'MISSING'}".` });
  }
  if (!slug || !SLUG_REGEX.test(slug)) {
    findings.push({ severity: 'BLOCKING', field: 'slug', message: `Invalid or missing [slug]: "${slug || 'MISSING'}".` });
  } else if (existingSlugs.includes(slug)) {
    findings.push({ severity: 'BLOCKING', field: 'slug', message: `Duplicate [slug] "${slug}" already exists in existing_slugs[].` });
  }
  if (!ALLOWED_STATUSES.has(status)) {
    findings.push({ severity: 'BLOCKING', field: 'status', message: `Invalid or missing [status]: "${status || 'MISSING'}".` });
  }
  if (year && !/^\d{4}$/.test(year)) {
    findings.push({ severity: 'BLOCKING', field: 'year', message: `Invalid [year] "${year}" (expected 4-digit year).` });
  } else if (!year && type !== 'about') {
    findings.push({ severity: 'OPTIONAL', field: 'year', message: '[year] is blank.' });
  }
  if (Boolean(extLabel) !== Boolean(extUrl)) {
    findings.push({ severity: 'BLOCKING', field: 'external_url', message: 'Paired tag mismatch between [external_url_label] and [external_url].' });
  }
  if (!tagsRaw) {
    findings.push({ severity: 'OPTIONAL', field: 'tags', message: '[tags] is blank.' });
  }
  const descElChars = unicodeLen(descEl);
  const descEnChars = unicodeLen(descEn);
  if (!descEl) {
    findings.push({ severity: 'OPTIONAL', field: 'description_el', message: '[description_el] is blank.' });
  } else if (descElChars > 160) {
    findings.push({ severity: 'BLOCKING', field: 'description_el', message: `[description_el] exceeds 160 chars (${descElChars}).` });
  }
  if (!descEn) {
    findings.push({ severity: 'OPTIONAL', field: 'description_en', message: '[description_en] is blank.' });
  } else if (descEnChars > 160) {
    findings.push({ severity: 'BLOCKING', field: 'description_en', message: `[description_en] exceeds 160 chars (${descEnChars}).` });
  }

  // Formatting hygiene against Markdown export
  if (latestEntryMd) {
    for (const line of latestEntryMd.split('\n')) {
      const t = line.trim();
      if (/^#{1,6}\s+.*\\?\[[a-z_]+\\?\]/i.test(t)) {
        findings.push({ severity: 'BLOCKING', field: 'hygiene', message: `Heading style on structural tag: "${t}"` });
      }
      if (/\*\*\\?\[\/?[a-z_]+\\?\]\*\*/i.test(t)) {
        findings.push({ severity: 'BLOCKING', field: 'hygiene', message: `Bold wrapper on structural tag: "${t}"` });
      }
    }
    const mdTitleEl = extractTagValue(mdUnescaped, type === 'poem' ? 'poem_title' : type === 'publication' ? 'publication_title' : 'about_me_title_el').value;
    const mdTitleEn = extractTagValue(mdUnescaped, type === 'poem' ? 'poem_title_en' : type === 'publication' ? 'publication_title_en' : 'about_me_title_en').value;
    if (/\[[^\]]+\]\([^)]+\)/.test(mdTitleEl) || /\[[^\]]+\]\([^)]+\)/.test(mdTitleEn)) {
      findings.push({ severity: 'BLOCKING', field: 'title_link', message: 'Inline link detected inside title.' });
    }
  }

  // Suspected source typos (flagged for human confirmation only — never silently rewritten)
  const typoNotes = [
    ...detectSuspectedTypos(bodyEl, '[el]'),
    ...detectSuspectedTypos(bodyEn, '[en]'),
  ];
  for (const note of typoNotes) {
    findings.push({ severity: 'INFO', field: 'source_typo_check', message: note });
  }

  // Content similarity check against prior unpublished/published entries (e.g., ekdidomenos vs choris-titlo)
  const normLatestStart = normalizePoemLines(bodyEl).split('\n').slice(0, 3).join(' ').toLowerCase();
  const duplicateContentHits = [];
  if (normLatestStart.length >= 25) {
    const priorRegex = /\[entry\]([\s\S]*?)\[\/entry\]/g;
    const beforeTail = isolated.strippedTxt.slice(0, isolated.strippedTxt.lastIndexOf('[entry]'));
    let pm;
    while ((pm = priorRegex.exec(beforeTail)) !== null) {
      const pSlug = extractTagValue(pm[1], 'slug').value;
      const pStatus = extractTagValue(pm[1], 'status').value;
      const pBody = extractTagValue(pm[1], 'poem').value || extractTagValue(pm[1], 'publication').value;
      const pStart = normalizePoemLines(pBody).split('\n').slice(0, 3).join(' ').toLowerCase();
      if (pSlug && pSlug !== slug && pStart && pStart.slice(0, 20) === normLatestStart.slice(0, 20)) {
        duplicateContentHits.push({ slug: pSlug, status: pStatus });
      }
    }
  }

  const report = {
    schemaVersion: 1,
    evaluatedAt: new Date().toISOString(),
    sourceDocument: SOURCE_DOC_TITLE,
    sourceExports: {
      txt: path.resolve(fromTxt),
      md: fromMd ? path.resolve(fromMd) : null,
      html: fromHtml ? path.resolve(fromHtml) : null,
    },
    schema_rules_text: schemaRulesText,
    existing_slugs: existingSlugs,
    prior_entries: priorEntries,
    orphaned_stub: orphanedStub,
    extracted: {
      type,
      slug,
      status,
      year: year || null,
      tags: tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [],
      external_url_label: extLabel || null,
      external_url: extUrl || null,
      description_el: descEl || null,
      description_en: descEn || null,
      desc_el_chars: descElChars,
      desc_en_chars: descEnChars,
      editorial_note: editorialNote || null,
      title_el: titleEl,
      title_en: titleEn || null,
      body_el: normalizePoemLines(bodyEl),
      body_en: bodyEn ? normalizePoemLines(bodyEn) : null,
    },
    has_el: hasEl,
    has_en: hasEn,
    missing_language: missingLanguage,
    duplicate_content_matches: duplicateContentHits,
    audit_findings: findings,
    latest_entry_text: latestEntryTxt,
  };

  const outPath = path.join(stateDir, 'wlon-p1-audit.json');
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  console.log(`Phase 1 Checkpoint 1 PASSED`);
  console.log(`  Report: .agent/state/wlon-p1-audit.json`);
  console.log(`  Existing slugs indexed: ${existingSlugs.length}`);
  console.log(`  Latest entry: ${slug} (${type} · ${status} · missing_language=${missingLanguage})`);
  console.log(`  desc_el_chars=${descElChars}, desc_en_chars=${descEnChars}`);
  console.log(`  Orphaned stub detected: ${orphanedStub.present}${orphanedStub.detected_slug ? ` (${orphanedStub.detected_slug})` : ''}`);
  console.log(`  Duplicate content matches: ${duplicateContentHits.map((d) => `${d.slug}(${d.status})`).join(', ') || 'none'}`);
  console.log(`  Findings: ${findings.length}`);
}

// ============================================================================
// Subcommand: p2-validate (Deterministic Checkpoint 2 Validator)
// ============================================================================
function runP2Validate(args) {
  const p1Path = path.join(stateDir, 'wlon-p1-audit.json');
  const p2Path = readArgValue(args, '--candidate') || path.join(stateDir, 'wlon-p2-candidate.json');

  if (!fs.existsSync(p1Path)) throw new Error('Missing .agent/state/wlon-p1-audit.json.');
  if (!fs.existsSync(p2Path)) throw new Error(`Missing candidate file: ${p2Path}`);

  const p1 = JSON.parse(fs.readFileSync(p1Path, 'utf8'));
  const p2 = JSON.parse(fs.readFileSync(p2Path, 'utf8'));

  const errors = [];
  const block = normalizeNewlines(p2.corrected_entry_block || '').trim();

  if (!block.startsWith('[entry]') || !block.endsWith('[/entry]')) {
    errors.push('corrected_entry_block must start with [entry] and end with [/entry].');
  }

  const tagAudit = checkTagBalanceAndBareText(block);
  errors.push(...tagAudit.issues);
  if (tagAudit.bareFragments.length > 0) {
    errors.push(`Bare/unwrapped text detected in corrected_entry_block: ${tagAudit.bareFragments.join(' | ')}`);
  }

  if (/\[author_el\]|\[author_en\]/i.test(block)) {
    errors.push('Forbidden [author_el]/[author_en] tags present in corrected_entry_block.');
  }

  const type = extractTagValue(block, 'type').value;
  const slug = extractTagValue(block, 'slug').value;
  const status = extractTagValue(block, 'status').value;
  const descEl = extractTagValue(block, 'description_el').value;
  const descEn = extractTagValue(block, 'description_en').value;

  if (!ALLOWED_TYPES.has(type)) errors.push(`Invalid [type]: "${type}".`);
  if (!slug || !SLUG_REGEX.test(slug)) errors.push(`Invalid [slug]: "${slug}".`);
  if (!ALLOWED_STATUSES.has(status)) errors.push(`Invalid [status]: "${status}".`);
  if (p1.existing_slugs.includes(slug)) {
    errors.push(`Proposed [slug] "${slug}" collides with existing_slugs[].`);
  }

  const actualDescElChars = unicodeLen(descEl);
  const actualDescEnChars = unicodeLen(descEn);
  if (actualDescElChars > 160) errors.push(`description_el too long (${actualDescElChars} > 160).`);
  if (actualDescEnChars > 160) errors.push(`description_en too long (${actualDescEnChars} > 160).`);
  if (typeof p2.desc_el_chars === 'number' && p2.desc_el_chars !== actualDescElChars) {
    errors.push(`desc_el_chars mismatch (reported ${p2.desc_el_chars}, actual ${actualDescElChars}).`);
  }
  if (typeof p2.desc_en_chars === 'number' && p2.desc_en_chars !== actualDescEnChars) {
    errors.push(`desc_en_chars mismatch (reported ${p2.desc_en_chars}, actual ${actualDescEnChars}).`);
  }

  // Source Text Lock verification (must preserve original literary wording verbatim)
  const candBodyEl = normalizePoemLines(
    extractTagValue(block, type === 'poem' ? 'poem' : type === 'publication' ? 'publication' : 'about_me_el').value,
  );
  const candBodyEn = normalizePoemLines(
    extractTagValue(block, type === 'poem' ? 'poem_en' : type === 'publication' ? 'publication_en' : 'about_me_en').value,
  );

  if (p1.has_el && p1.extracted.body_el) {
    if (candBodyEl !== normalizePoemLines(p1.extracted.body_el)) {
      errors.push('Source Text Lock violation: original Greek body text was altered between Phase 1 and Phase 2.');
    }
  }
  if (p1.has_en && p1.extracted.body_en) {
    if (candBodyEn !== normalizePoemLines(p1.extracted.body_en)) {
      errors.push('Source Text Lock violation: original English body text was altered between Phase 1 and Phase 2.');
    }
  }

  if (errors.length > 0) {
    console.error('Phase 2 Checkpoint 2 FAILED:');
    for (const e of errors) console.error(`  [!] ${e}`);
    process.exitCode = 1;
    return;
  }

  console.log('Phase 2 Checkpoint 2 PASSED:');
  console.log(`  slug=${slug} (${type} · ${status})`);
  console.log(`  desc_el_chars=${actualDescElChars}/160, desc_en_chars=${actualDescEnChars}/160`);
  console.log(`  Source Text Lock: verbatim match (${p1.has_el ? 'EL' : ''}${p1.has_el && p1.has_en ? '+' : ''}${p1.has_en ? 'EN' : ''})`);
  console.log(`  needs_confirmation items: ${(p2.needs_confirmation || []).length}`);
}

// ============================================================================
// Subcommand: p3-build-html (Surgical HTML Patch Builder for Google Doc)
// ============================================================================
function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderNormalTextBlockHtml(blockText) {
  const P_STYLE = 'padding:0;margin:0;color:#212529;font-size:11pt;font-family:&quot;Inter&quot;;line-height:1.3;orphans:2;widows:2;text-align:left';
  const P_EMPTY_STYLE = 'padding:0;margin:0;color:#212529;font-size:11pt;font-family:&quot;Inter&quot;;line-height:1.3;orphans:2;widows:2;height:11pt;text-align:left';
  const SPAN_NORMAL = 'color:#212529;font-weight:400;text-decoration:none;vertical-align:baseline;font-size:11pt;font-family:&quot;Inter&quot;;font-style:normal';

  return normalizeNewlines(blockText)
    .split('\n')
    .map((line) => {
      if (line.trim() === '') {
        return `<p style="${P_EMPTY_STYLE}"><span style="${SPAN_NORMAL}"></span></p>`;
      }
      return `<p style="${P_STYLE}"><span style="${SPAN_NORMAL}">${escHtml(line)}</span></p>`;
    })
    .join('');
}

function runP3BuildHtml(args) {
  const backupHtmlPath = readArgValue(args, '--backup-html');
  const outHtmlPath = readArgValue(args, '--out-html');
  const removeOrphanedStub = args.includes('--remove-orphaned-stub');
  const p1Path = path.join(stateDir, 'wlon-p1-audit.json');
  const p2Path = path.join(stateDir, 'wlon-p2-candidate.json');

  if (!backupHtmlPath || !outHtmlPath) {
    throw new Error('Usage: node ./scripts/wlon-phases.mjs p3-build-html --backup-html <in> --out-html <out> [--remove-orphaned-stub]');
  }

  const p1 = JSON.parse(fs.readFileSync(p1Path, 'utf8'));
  const p2 = JSON.parse(fs.readFileSync(p2Path, 'utf8'));
  const html = fs.readFileSync(path.resolve(backupHtmlPath), 'utf8');

  const entryMarker = '[entry]';
  const closeBodyIdx = html.lastIndexOf('</body>');
  if (closeBodyIdx === -1) throw new Error('Invalid backup HTML: missing </body>.');

  const allEntryPositions = [];
  let pos = 0;
  while ((pos = html.indexOf(entryMarker, pos)) !== -1) {
    // Skip [schema_rules] line mentioning [entry] ... [/entry]
    const snippet = html.slice(pos, pos + 20);
    if (!snippet.includes('...')) {
      allEntryPositions.push(pos);
    }
    pos += entryMarker.length;
  }

  if (allEntryPositions.length === 0) {
    throw new Error('Could not locate any [entry] markers in backup HTML.');
  }

  // If removing orphaned stub AND p1 detected one, replace from second-to-last [entry] <p>; otherwise replace from bottom-most [entry] <p>
  const targetIdx =
    removeOrphanedStub && p1.orphaned_stub?.present && allEntryPositions.length >= 2
      ? allEntryPositions[allEntryPositions.length - 2]
      : allEntryPositions[allEntryPositions.length - 1];

  const replaceStart = html.lastIndexOf('<p', targetIdx);
  if (replaceStart === -1) throw new Error('Could not locate enclosing <p> tag for replacement start.');

  const replacementHtml = renderNormalTextBlockHtml(p2.corrected_entry_block);
  let updated = html.slice(0, replaceStart) + replacementHtml + html.slice(closeBodyIdx);

  // Google Docs table import compatibility fix for [draft_content] table & strip any Google redirect URLs
  updated = unwrapGoogleRedirectUrls(updated)
    .replace('<thead>', '<tbody>')
    .replace('<tbody></tbody></tr>', '</tr>');

  fs.writeFileSync(path.resolve(outHtmlPath), updated, 'utf8');
  console.log(`Built patched HTML: ${outHtmlPath} (${updated.length} bytes, removeOrphanedStub=${removeOrphanedStub})`);
}

// ============================================================================
// Subcommand: p3-verify (Post-Write Tail & Integrity Verification)
// ============================================================================
function runP3Verify(args) {
  const fromTxt = readArgValue(args, '--from-txt');
  const fromMd = readArgValue(args, '--from-md');
  if (!fromTxt) throw new Error('Usage: node ./scripts/wlon-phases.mjs p3-verify --from-txt <path> [--from-md <path>]');

  const p1 = JSON.parse(fs.readFileSync(path.join(stateDir, 'wlon-p1-audit.json'), 'utf8'));
  const p2 = JSON.parse(fs.readFileSync(path.join(stateDir, 'wlon-p2-candidate.json'), 'utf8'));
  const txtRaw = fs.readFileSync(path.resolve(fromTxt), 'utf8');
  const mdRaw = fromMd && fs.existsSync(fromMd) ? fs.readFileSync(path.resolve(fromMd), 'utf8') : '';

  const errors = [];
  if (!txtRaw.includes('[draft_content]') || !txtRaw.includes('[/draft_content]')) {
    errors.push('[draft_content] block missing after write.');
  }
  const isolated = isolateTailAndPriorBlocks(txtRaw, mdRaw);
  if (isolated.error) {
    errors.push(isolated.error);
  } else {
    if (JSON.stringify(isolated.existingSlugs) !== JSON.stringify(p1.existing_slugs)) {
      errors.push(`Prior existing_slugs changed! Before=${p1.existing_slugs.length}, After=${isolated.existingSlugs.length}`);
    }
    const normAfter = isolated.latestEntryTxt.replace(/\n{2,}/g, '\n').trim();
    const normExpected = normalizeNewlines(p2.corrected_entry_block).replace(/\n{2,}/g, '\n').trim();
    if (normAfter !== normExpected) {
      errors.push('Post-write tail [entry] block does not match approved corrected_entry_block verbatim.');
    }
    if (isolated.orphanedStub.present) {
      errors.push(`Orphaned stub still present above tail entry (${isolated.orphanedStub.detected_slug || 'UNKNOWN'}).`);
    }
  }

  if (errors.length > 0) {
    console.error('Phase 3 Post-Write Verification FAILED:');
    for (const e of errors) console.error(`  [!] ${e}`);
    process.exitCode = 1;
    return;
  }

  console.log('Phase 3 Post-Write Verification PASSED:');
  console.log(`  Prior slugs preserved verbatim: ${isolated.existingSlugs.length}`);
  console.log('  [draft_content] preserved intact');
  console.log('  Tail [entry]...[/entry] matches approved block verbatim');
}

// ============================================================================
// Dispatcher
// ============================================================================
const [cmd, ...restArgs] = process.argv.slice(2);
switch (cmd) {
  case 'p0':
    runP0();
    break;
  case 'p1':
    runP1(restArgs);
    break;
  case 'p2-validate':
    runP2Validate(restArgs);
    break;
  case 'p3-build-html':
    runP3BuildHtml(restArgs);
    break;
  case 'p3-verify':
    runP3Verify(restArgs);
    break;
  default:
    console.error('Usage: node ./scripts/wlon-phases.mjs <p0|p1|p2-validate|p3-build-html|p3-verify> [flags]');
    process.exit(1);
}
