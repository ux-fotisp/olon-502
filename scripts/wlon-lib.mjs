/**
 * Shared deterministic parser, SHA-256 hasher, Strict Schema Auditor, and MDX serializer
 * for `"Wlon-Content — Ingestion-Ready"` -> `olon-502` (Astro 5 Content Collections).
 *
 * Hard Rules:
 * - Never hardcode Google Doc IDs or secrets (resolves via `WLON_GDOC_ID` in `.env` or `gdrive readonly search`).
 * - Author is permanently hardcoded: `Φώτιος Παστράκης` (EL) / `Fotios Pastrakis` (EN).
 * - Never guess missing metadata (`[slug]`, `[year]`, `[status]`, `[tags]`, or English translations).
 * - Never alter or remove a `[slug]` recorded as `published` in `content-manifest.lock.json` without explicit human override.
 */

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const AUTHOR_EL = 'Φώτιος Παστράκης';
export const AUTHOR_EN = 'Fotios Pastrakis';
export const SOURCE_DOC_TITLE = 'Wlon-Content — Ingestion-Ready';

export const ALLOWED_TYPES = new Set(['about', 'poem', 'publication']);
export const ALLOWED_STATUSES = new Set(['published', 'unpublished', 'draft_ignore']);
export const SLUG_REGEX = /^[a-z0-9-]+$/;
export const WLON_SCOPE_KEYWORD_REGEX =
  /Wlon-Content|olon-502|\[entry\]|schema_rules|document-auditor|wlon-ingestion|wlon-p[0-3]/i;

export function isWlonScopeSignal(filePath, content = '') {
  return /(wlon|olon|document-auditor)/i.test(filePath) || WLON_SCOPE_KEYWORD_REGEX.test(content);
}

export const KNOWN_STRUCTURAL_TAGS = new Set([
  'entry',
  'type',
  'slug',
  'status',
  'year',
  'tags',
  'external_url_label',
  'external_url',
  'description_el',
  'description_en',
  'poem_title',
  'poem',
  'poem_title_en',
  'poem_en',
  'publication_title',
  'publication',
  'publication_title_en',
  'publication_en',
  'about_me_title_el',
  'about_me_el',
  'about_me_title_en',
  'about_me_en',
  'editorial_note',
]);

export function loadDotEnv(repoRoot) {
  const envPath = path.join(repoRoot, '.env');
  const out = {};
  if (!fs.existsSync(envPath)) return out;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key) out[key] = val;
  }
  return out;
}

export function resolveGdocId(repoRoot) {
  const envVars = loadDotEnv(repoRoot);
  const fromEnv = (process.env.WLON_GDOC_ID || envVars.WLON_GDOC_ID || '').trim();
  if (fromEnv) return fromEnv;

  // Dynamic resolution via authenticated `gdrive` CLI search by exact document title
  const rawJson = execFileSync(
    'gdrive',
    ['readonly', 'search', '--name-exact', SOURCE_DOC_TITLE, '--json'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const matches = JSON.parse(rawJson || '[]');
  if (!Array.isArray(matches) || matches.length === 0 || !matches[0]?.id) {
    throw new Error(
      `Could not resolve Google Doc "${SOURCE_DOC_TITLE}". Set WLON_GDOC_ID in .env or sign in to gdrive.`,
    );
  }
  return String(matches[0].id);
}

export function exportGdocBuffers(repoRoot) {
  const docId = resolveGdocId(repoRoot);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wlon-gdoc-'));
  const txtPath = path.join(tmpDir, 'wlon.txt');
  const mdPath = path.join(tmpDir, 'wlon.md');
  try {
    execFileSync('gdrive', ['readonly', 'export', docId, txtPath, '--format', 'txt'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    execFileSync('gdrive', ['readonly', 'export', docId, mdPath, '--format', 'md'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return {
      docId,
      txt: fs.readFileSync(txtPath, 'utf8'),
      md: fs.readFileSync(mdPath, 'utf8'),
    };
  } catch (err) {
    const stderr = err?.stderr ? String(err.stderr) : String(err?.message || err);
    if (stderr.includes('no credentials found')) {
      throw new Error(
        'Antigravity injects OAuth credentials only into top-level `gdrive` shell invocations (not Node child processes). Export `.txt` and `.md` via top-level `gdrive readonly export` first, then pass `--from-txt <path> --from-md <path>`.',
      );
    }
    throw err;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function normalizeNewlines(input) {
  return input
    .replace(/^\uFEFF/, '')
    .replace(/\u00A0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

export function unescapeMdStructuralTags(mdText) {
  // Unescape backslash-escaped square brackets and underscores on tag names for structural alignment
  return normalizeNewlines(mdText);
}

export function stripExcludedRegions(rawText) {
  let cleaned = normalizeNewlines(rawText);
  // Strip [schema_rules]...[/schema_rules] (both plain and markdown-escaped)
  cleaned = cleaned.replace(/\\?\[schema\\?_rules\\?\][\s\S]*?\\?\[\/schema\\?_rules\\?\]/g, '');
  // Strip [draft_content]...[/draft_content]
  cleaned = cleaned.replace(/\\?\[draft\\?_content\\?\][\s\S]*?\\?\[\/draft\\?_content\\?\]/g, '');
  return cleaned;
}

export function sha256Hex(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

export function unwrapGoogleRedirectUrls(input) {
  return input.replace(
    /https?:\/\/(?:www\.)?google\.com\/url\?(?:[^"'\s)]*?&)?q=([^"'\s&)]+)(?:&[^"'\s)]*)?/gi,
    (_match, encodedTarget) => {
      try {
        return decodeURIComponent(encodedTarget);
      } catch {
        return encodedTarget;
      }
    },
  );
}

export function extractEntryBlocks(txtRaw, mdRaw = '') {
  const cleanTxt = stripExcludedRegions(unwrapGoogleRedirectUrls(txtRaw));
  const cleanMd = mdRaw ? stripExcludedRegions(unwrapGoogleRedirectUrls(mdRaw)) : '';

  const txtRegex = /\[entry\]([\s\S]*?)\[\/entry\]/g;
  const mdRegex = /\\?\[entry\\?\]([\s\S]*?)\\?\[\/entry\\?\]/g;

  const mdBlocks = [];
  if (cleanMd) {
    let mm;
    while ((mm = mdRegex.exec(cleanMd)) !== null) {
      mdBlocks.push(mm[0].trim());
    }
  }

  const blocks = [];
  let m;
  let idx = 0;
  while ((m = txtRegex.exec(cleanTxt)) !== null) {
    const rawBlock = `[entry]\n${m[1].trim()}\n[/entry]`;
    // Collapse Google Docs double-blank-lines inside plain-text export to single blank lines for canonical hashing
    const canonicalTxt = rawBlock.replace(/\n{3,}/g, '\n\n');
    const mdBlock = mdBlocks[idx] || '';
    const canonicalForHash = mdBlock
      ? mdBlock.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n')
      : canonicalTxt.replace(/[ \t]+$/gm, '');
    blocks.push({
      index: idx,
      rawTxt: canonicalTxt,
      rawMd: mdBlock,
      hash: sha256Hex(canonicalForHash),
    });
    idx++;
  }
  return blocks;
}

function unescapeGoogleMarkdown(md) {
  return unwrapGoogleRedirectUrls(md)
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

export function parseAndAuditEntry(block, allSeenSlugs, lockManifest) {
  const txtSource = block.rawTxt;
  const mdSourceRaw = block.rawMd || '';
  const mdUnescaped = mdSourceRaw ? unescapeGoogleMarkdown(mdSourceRaw) : txtSource;

  const blockingIssues = [];
  const optionalChecks = [];
  const hygieneNotes = [];

  // 1. Formatting Hygiene Checks against raw Markdown export
  if (mdSourceRaw) {
    for (const line of mdSourceRaw.split('\n')) {
      const trimmed = line.trim();
      // Heading markers on structural tags
      if (/^#{1,6}\s+.*\\?\[[a-z_]+\\?\]/i.test(trimmed)) {
        blockingIssues.push(`Heading style applied to structural tag line: "${trimmed}"`);
      }
      // Bold wrapper around structural tags (`**[tag]**` or `**\[tag\]**`)
      if (/\*\*\\?\[\/?[a-z_]+\\?\]\*\*/i.test(trimmed)) {
        blockingIssues.push(`Bold formatting applied to structural tag: "${trimmed}"`);
      }
    }
  }

  // Malformed closing tags check (`[/tag` without `]` or `[ /tag]`)
  const malformedClose = txtSource.match(/\[\s+\/[a-z_]+\]|\[\/[a-z_]+(?![a-z0-9_\]])/gi);
  if (malformedClose) {
    blockingIssues.push(`Malformed closing tag(s) detected: ${malformedClose.join(', ')}`);
  }

  // Check forbidden legacy [author_el] / [author_en] tags (removed per guideline; hardcoded to Fotios Pastrakis)
  if (/\[author_el\]|\[author_en\]/i.test(txtSource)) {
    blockingIssues.push(
      'Deprecated [author_el]/[author_en] tag present — remove from doc (Author is permanently hardcoded to Φώτιος Παστράκης / Fotios Pastrakis).',
    );
  }

  // Extract metadata & content fields (preferring mdUnescaped for body prose/about so bold/italic/links survive)
  const typeField = extractTagValue(txtSource, 'type');
  const slugField = extractTagValue(txtSource, 'slug');
  const statusField = extractTagValue(txtSource, 'status');
  const yearField = extractTagValue(txtSource, 'year');
  const tagsField = extractTagValue(txtSource, 'tags');
  const extLabelField = extractTagValue(txtSource, 'external_url_label');
  const extUrlField = extractTagValue(txtSource, 'external_url');
  const descElField = extractTagValue(txtSource, 'description_el');
  const descEnField = extractTagValue(txtSource, 'description_en');
  const editorialNoteField = extractTagValue(txtSource, 'editorial_note');

  const status = statusField.value;
  if (status === 'draft_ignore') {
    return { skippedDraft: true, slug: slugField.value || null, status };
  }

  // Required: [type]
  const type = typeField.value;
  if (!typeField.present || !ALLOWED_TYPES.has(type)) {
    blockingIssues.push(
      `Missing or invalid [type] ("${type || 'MISSING'}"). Expected about | poem | publication.`,
    );
  }

  // Required: [slug]
  const slug = slugField.value;
  if (!slugField.present || !slug) {
    blockingIssues.push('Missing required [slug].');
  } else if (!SLUG_REGEX.test(slug)) {
    blockingIssues.push(`Invalid [slug] "${slug}" — must match /^[a-z0-9-]+$/.`);
  } else if (allSeenSlugs.has(slug)) {
    blockingIssues.push(`Duplicate [slug] "${slug}" across document entries.`);
  } else {
    allSeenSlugs.add(slug);
  }

  // Required: [status]
  if (!statusField.present || !ALLOWED_STATUSES.has(status)) {
    blockingIssues.push(
      `Missing or invalid [status] ("${status || 'MISSING'}"). Expected published | unpublished | draft_ignore.`,
    );
  }

  // Optional: [year]
  let year = null;
  if (!yearField.present || !yearField.value) {
    if (type !== 'about') {
      optionalChecks.push('[year] is blank/omitted (confirm null or provide 4-digit year).');
    }
  } else if (!/^\d{4}$/.test(yearField.value)) {
    blockingIssues.push(`Invalid [year] "${yearField.value}" — must be a 4-digit year.`);
  } else {
    year = Number(yearField.value);
  }

  // Optional: [tags]
  let tags = [];
  if (!tagsField.present || !tagsField.value) {
    optionalChecks.push('[tags] is blank/omitted (confirm [] or provide comma-separated SEO tags).');
  } else {
    tags = tagsField.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }

  // Optional paired check: [external_url] <-> [external_url_label]
  const externalUrlLabel = extLabelField.present && extLabelField.value ? extLabelField.value : null;
  const externalUrl = extUrlField.present && extUrlField.value ? extUrlField.value : null;
  if (Boolean(externalUrl) !== Boolean(externalUrlLabel)) {
    blockingIssues.push(
      'Paired tag mismatch: [external_url] and [external_url_label] must either both be provided or both omitted.',
    );
  }
  if (externalUrl) {
    try {
      const parsedUrl = new URL(externalUrl);
      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        blockingIssues.push(`Invalid [external_url] protocol "${parsedUrl.protocol}".`);
      } else if (parsedUrl.protocol === 'http:') {
        hygieneNotes.push(
          `[external_url] uses legacy http:// (${parsedUrl.hostname}) — permitted only when upstream host lacks TLS.`,
        );
      }
    } catch {
      blockingIssues.push(`Malformed [external_url]: "${externalUrl}".`);
    }
  }

  // Type-specific content extraction & bilingual checks
  let titleEl = '';
  let titleEn = null;
  let bodyEl = '';
  let bodyEn = null;
  let hasEnglishTranslation = false;

  if (type === 'poem') {
    const tEl = extractTagValue(txtSource, 'poem_title');
    const bEl = extractTagValue(txtSource, 'poem');
    const tEn = extractTagValue(txtSource, 'poem_title_en');
    const bEn = extractTagValue(txtSource, 'poem_en');

    if (!tEl.present || !tEl.value) blockingIssues.push('Missing required [poem_title].');
    if (!bEl.present || !bEl.value) blockingIssues.push('Missing required [poem] body.');

    if (Boolean(tEn.value) !== Boolean(bEn.value)) {
      blockingIssues.push(
        'Bilingual paired-tag mismatch: [poem_title_en] and [poem_en] must both be non-empty or both omitted.',
      );
    }

    titleEl = tEl.value;
    titleEn = tEn.value || null;
    bodyEl = bEl.value;
    bodyEn = bEn.value || null;
    hasEnglishTranslation = Boolean(bodyEn);

    // Check inline links in titles
    if (mdSourceRaw) {
      const mdTitleEl = extractTagValue(mdUnescaped, 'poem_title').value;
      const mdTitleEn = extractTagValue(mdUnescaped, 'poem_title_en').value;
      if (/\[[^\]]+\]\([^)]+\)/.test(mdTitleEl) || /\[[^\]]+\]\([^)]+\)/.test(mdTitleEn)) {
        blockingIssues.push('Poem title contains forbidden inline link.');
      }
    }
  } else if (type === 'publication') {
    const tEl = extractTagValue(txtSource, 'publication_title');
    const bEl = extractTagValue(mdUnescaped, 'publication');
    const tEn = extractTagValue(txtSource, 'publication_title_en');
    const bEn = extractTagValue(mdUnescaped, 'publication_en');

    if (!tEl.present || !tEl.value) blockingIssues.push('Missing required [publication_title].');
    if (!bEl.present || !bEl.value) blockingIssues.push('Missing required [publication] body.');

    if (Boolean(tEn.value) !== Boolean(bEn.value)) {
      blockingIssues.push(
        'Bilingual paired-tag mismatch: [publication_title_en] and [publication_en] must both be non-empty or both omitted.',
      );
    }

    titleEl = tEl.value;
    titleEn = tEn.value || null;
    bodyEl = bEl.value;
    bodyEn = bEn.value || null;
    hasEnglishTranslation = Boolean(bodyEn);

    if (mdSourceRaw) {
      const mdTitleEl = extractTagValue(mdUnescaped, 'publication_title').value;
      const mdTitleEn = extractTagValue(mdUnescaped, 'publication_title_en').value;
      if (/\[[^\]]+\]\([^)]+\)/.test(mdTitleEl) || /\[[^\]]+\]\([^)]+\)/.test(mdTitleEn)) {
        blockingIssues.push('Publication title contains forbidden inline link.');
      }
    }

    // Accidental mid-word line break check inside prose paragraphs
    const checkMidWord = (prose, label) => {
      const lines = prose.split('\n');
      for (let i = 0; i < lines.length - 1; i++) {
        const cur = lines[i].trim();
        const nxt = lines[i + 1].trim();
        if (!cur || !nxt) continue;
        // Skip list items, headings, italic verses, postscripts
        if (/^[-*0-9]/.test(nxt) || nxt.endsWith('*') || cur.endsWith('*')) continue;
        // Flag if a prose line ends with a bare 1-2 letter fragment followed immediately by lowercase letters on next line
        if (/\s[\p{L}]{1,2}$/u.test(cur) && /^[\p{Ll}]{1,12}\b/u.test(nxt)) {
          blockingIssues.push(
            `Suspected accidental mid-word line break in ${label}: "${cur.slice(-25)}" / "${nxt.slice(0, 25)}"`,
          );
        }
      }
    };
    if (bodyEl) checkMidWord(bodyEl, '[publication]');
    if (bodyEn) checkMidWord(bodyEn, '[publication_en]');
  } else if (type === 'about') {
    const tEl = extractTagValue(txtSource, 'about_me_title_el');
    const bEl = extractTagValue(mdUnescaped, 'about_me_el');
    const tEn = extractTagValue(txtSource, 'about_me_title_en');
    const bEn = extractTagValue(mdUnescaped, 'about_me_en');

    if (!tEl.present || !tEl.value) blockingIssues.push('Missing required [about_me_title_el].');
    if (!bEl.present || !bEl.value) blockingIssues.push('Missing required [about_me_el].');
    if (!tEn.present || !tEn.value) blockingIssues.push('Missing required [about_me_title_en].');
    if (!bEn.present || !bEn.value) blockingIssues.push('Missing required [about_me_en].');

    titleEl = tEl.value;
    titleEn = tEn.value || null;
    bodyEl = bEl.value;
    bodyEn = bEn.value || null;
    hasEnglishTranslation = Boolean(bodyEn);
  }

  // Immutability check against lockfile
  if (lockManifest?.entries && slug && lockManifest.entries[slug]) {
    const prev = lockManifest.entries[slug];
    if (prev.status === 'published' && prev.type !== type) {
      blockingIssues.push(
        `Immutability violation: published slug "${slug}" changed type from "${prev.type}" to "${type}".`,
      );
    }
  }

  const descriptionEl = descElField.present && descElField.value ? descElField.value : null;
  const descriptionEn = descEnField.present && descEnField.value ? descEnField.value : null;
  if (status === 'published' && (!descriptionEl || !descriptionEn)) {
    optionalChecks.push(
      'SEO recommendation: [description_el] or [description_en] is blank (recommended <= 160 chars for meta/OG tags).',
    );
  }

  const previewLines = (bodyEl || txtSource)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2);

  return {
    skippedDraft: false,
    index: block.index,
    hash: block.hash,
    type,
    slug: slug || 'MISSING_SLUG',
    status,
    year,
    authorEl: AUTHOR_EL,
    authorEn: AUTHOR_EN,
    externalUrlLabel,
    externalUrl,
    tags,
    hasEnglishTranslation,
    titleEl,
    titleEn,
    descriptionEl,
    descriptionEn,
    bodyEl,
    bodyEn,
    editorialNote: editorialNoteField.present ? editorialNoteField.value : null,
    previewLines,
    blockingIssues,
    optionalChecks,
    hygieneNotes,
  };
}

export function checkMissingImmutablePublishedSlugs(parsedEntries, lockManifest) {
  const violations = [];
  if (!lockManifest?.entries) return violations;
  const currentSlugs = new Set(parsedEntries.filter((e) => !e.skippedDraft).map((e) => e.slug));
  for (const [lockedSlug, meta] of Object.entries(lockManifest.entries)) {
    if (meta.status === 'published' && !currentSlugs.has(lockedSlug)) {
      violations.push(
        `Immutability violation: previously published slug "${lockedSlug}" is missing or renamed in source doc.`,
      );
    }
  }
  return violations;
}

export function collectionDirForType(type) {
  if (type === 'about') return 'about';
  if (type === 'poem') return 'poems';
  if (type === 'publication') return 'publications';
  throw new Error(`Unsupported entry type "${type}"`);
}

function yamlScalar(val) {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return JSON.stringify(String(val));
}

export function serializeEntryToMdx(entry) {
  const lines = [
    '---',
    `type: ${yamlScalar(entry.type)}`,
    `slug: ${yamlScalar(entry.slug)}`,
    `status: ${yamlScalar(entry.status)}`,
    `year: ${yamlScalar(entry.year)}`,
    `authorEl: ${yamlScalar(AUTHOR_EL)}`,
    `authorEn: ${yamlScalar(AUTHOR_EN)}`,
    `externalUrlLabel: ${yamlScalar(entry.externalUrlLabel)}`,
    `externalUrl: ${yamlScalar(entry.externalUrl)}`,
  ];

  if (!entry.tags || entry.tags.length === 0) {
    lines.push('tags: []');
  } else {
    lines.push('tags:');
    for (const tag of entry.tags) {
      lines.push(`  - ${yamlScalar(tag)}`);
    }
  }

  lines.push(
    `hasEnglishTranslation: ${yamlScalar(entry.hasEnglishTranslation)}`,
    `titleEl: ${yamlScalar(entry.titleEl)}`,
    `titleEn: ${yamlScalar(entry.titleEn)}`,
    `descriptionEl: ${yamlScalar(entry.descriptionEl)}`,
    `descriptionEn: ${yamlScalar(entry.descriptionEn)}`,
    '---',
    '',
    '<!-- [el] -->',
    entry.bodyEl,
    '<!-- [/el] -->',
  );

  if (entry.hasEnglishTranslation && entry.bodyEn) {
    lines.push('', '<!-- [en] -->', entry.bodyEn, '<!-- [/en] -->');
  }

  lines.push('');
  return lines.join('\n');
}
