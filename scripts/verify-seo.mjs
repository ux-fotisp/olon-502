#!/usr/bin/env node
/**
 * SEO-2 (Option A) Static Output Verifier (`npm run verify:seo`)
 *
 * Audits built `dist/` artifacts across Gates A–F:
 *   Gate A: Greek <head> parity on `/`, `/about`, `/poems`, `/poems/*`, `/publications`, `/publications/*`
 *   Gate B: English landing parity on `/en` and `/en/about` (zero data-lang-el prose)
 *   Gate C: Partial reciprocal hreflang on `/` <-> `/en` and `/about` <-> `/en/about`; zero on unpaired routes
 *   Gate D: Dual-DOM quarantine (`lang="en" data-nosnippet` on allowed tags only; zero `data-pagefind*`)
 *   Gate E: Sitemap & unified search index hygiene (includes required routes, excludes redirects/seeded posts/55 @Sipno details; no Pagefind, no inline payload)
 *   Gate F: Draft & editorial leak scan across `dist/` (.html, .xml, .json)
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');

if (!existsSync(distDir)) {
  console.error('[verify-seo] Missing dist/ directory. Run `npm run build` first.');
  process.exit(1);
}

let passed = 0;
let failed = 0;

function check(cond, label, detail = '') {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${label}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

function decodeHtmlEntities(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#34;/g, '"')
    .replace(/&#38;/g, '&')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function walkFiles(dir, predicate = () => true, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, predicate, out);
    } else if (predicate(entry.name, full)) {
      out.push(full);
    }
  }
  return out;
}

function relFromDist(absPath) {
  return path.relative(distDir, absPath).replace(/\\/g, '/');
}

function readDistHtml(relPath) {
  const full = path.join(distDir, relPath);
  if (!existsSync(full)) return null;
  return readFileSync(full, 'utf8');
}

function parseHead(html) {
  const htmlTag = (html.match(/<html\b[^>]*>/i) || [''])[0];
  const lang = (htmlTag.match(/\blang="([^"]*)"/i) || [null, null])[1];
  const routeLocale = (htmlTag.match(/\bdata-route-locale="([^"]*)"/i) || [null, null])[1];
  const title = decodeHtmlEntities((html.match(/<title>([\s\S]*?)<\/title>/i) || [null, ''])[1].trim());
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const description = descMatch ? decodeHtmlEntities(descMatch[1].trim()) : '';
  const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const canonical = canonicalMatch ? canonicalMatch[1] : null;
  const ogLocaleMatch = html.match(/<meta\s+property="og:locale"\s+content="([^"]*)"/i);
  const ogLocale = ogLocaleMatch ? ogLocaleMatch[1] : null;
  const ogLocaleAltMatches = [...html.matchAll(/<meta\s+property="og:locale:alternate"\s+content="([^"]*)"/gi)].map(
    (m) => m[1],
  );
  const hreflangs = [...html.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)].map(
    (m) => ({ hreflang: m[1], href: m[2] }),
  );
  return { lang, routeLocale, title, description, canonical, ogLocale, ogLocaleAltMatches, hreflangs };
}

const GREEK_RE = /[\u0370-\u03FF\u1F00-\u1FFF]/;
const ALLOWED_LANG_EN_TAGS = new Set(['div', 'span', 'section', 'article', 'p', 'aside', 'header']);

console.log('\n==> Gate A: Greek <head> Parity');
const poemDetails = walkFiles(path.join(distDir, 'poems'), (n, f) => n === 'index.html' && relFromDist(f) !== 'poems/index.html').map(relFromDist);
const pubDetails = walkFiles(path.join(distDir, 'publications'), (n, f) => n === 'index.html' && relFromDist(f) !== 'publications/index.html').map(relFromDist);
const gateAFiles = ['index.html', 'about/index.html', 'poems/index.html', 'publications/index.html', ...poemDetails, ...pubDetails];
const mdxBackedFiles = new Set(['about/index.html', ...poemDetails, ...pubDetails]);

for (const rel of gateAFiles) {
  const html = readDistHtml(rel);
  if (!html) {
    check(false, `Gate A: ${rel} exists`);
    continue;
  }
  const h = parseHead(html);
  const lenOk = !mdxBackedFiles.has(rel) || h.description.length <= 160;
  const ok =
    h.lang === 'el' &&
    h.ogLocale === 'el_GR' &&
    GREEK_RE.test(h.title) &&
    h.description.length > 0 &&
    GREEK_RE.test(h.description) &&
    lenOk;
  check(
    ok,
    `Gate A: ${rel}`,
    ok
      ? `lang=${h.lang}, og=${h.ogLocale}, descLen=${h.description.length}`
      : `lang=${h.lang}, og=${h.ogLocale}, title="${h.title}", descLen=${h.description.length}, desc="${h.description}"`,
  );
}

console.log('\n==> Gate B: English Landing Parity');
for (const rel of ['en/index.html', 'en/about/index.html']) {
  const html = readDistHtml(rel);
  if (!html) {
    check(false, `Gate B: ${rel} exists`);
    continue;
  }
  const h = parseHead(html);
  const hasDataLangEl = /\bdata-lang-el\b/.test(html);
  const descPureEn = h.description.length > 0 && /[A-Za-z]/.test(h.description) && !GREEK_RE.test(h.description);
  const titleHasEn = /[A-Za-z]/.test(h.title);
  const ok =
    h.lang === 'en' &&
    h.routeLocale === 'en' &&
    h.ogLocale === 'en_US' &&
    titleHasEn &&
    descPureEn &&
    !hasDataLangEl;
  check(
    ok,
    `Gate B: ${rel}`,
    ok
      ? `lang=${h.lang}, routeLocale=${h.routeLocale}, og=${h.ogLocale}, descLen=${h.description.length}, data-lang-el=0`
      : `lang=${h.lang}, routeLocale=${h.routeLocale}, og=${h.ogLocale}, title="${h.title}", desc="${h.description}", hasDataLangEl=${hasDataLangEl}`,
  );
}

console.log('\n==> Gate C: Partial Reciprocal hreflang');
const pairs = [
  ['index.html', 'en/index.html'],
  ['about/index.html', 'en/about/index.html'],
];
for (const [elRel, enRel] of pairs) {
  const elHtml = readDistHtml(elRel);
  const enHtml = readDistHtml(enRel);
  if (!elHtml || !enHtml) {
    check(false, `Gate C pair exists: ${elRel} <-> ${enRel}`);
    continue;
  }
  const elH = parseHead(elHtml);
  const enH = parseHead(enHtml);
  const mapOf = (arr) => Object.fromEntries(arr.map((x) => [x.hreflang, x.href]));
  const elMap = mapOf(elH.hreflangs);
  const enMap = mapOf(enH.hreflangs);
  const ok =
    elH.hreflangs.length === 3 &&
    enH.hreflangs.length === 3 &&
    elMap.el === elH.canonical &&
    elMap.en === enH.canonical &&
    elMap['x-default'] === elH.canonical &&
    enMap.el === elH.canonical &&
    enMap.en === enH.canonical &&
    enMap['x-default'] === elH.canonical &&
    elH.ogLocaleAltMatches.includes('en_US') &&
    enH.ogLocaleAltMatches.includes('el_GR');
  check(
    ok,
    `Gate C pair: ${elRel} <-> ${enRel}`,
    ok ? `${elH.canonical} <-> ${enH.canonical}` : `el=${JSON.stringify(elMap)} en=${JSON.stringify(enMap)}`,
  );
}

const unpairedFiles = [
  'poems/index.html',
  ...poemDetails,
  'publications/index.html',
  ...pubDetails,
  ...walkFiles(path.join(distDir, 'other-arts'), (n) => n === 'index.html').map(relFromDist),
  ...walkFiles(path.join(distDir, 'about'), (n, f) => n === 'index.html' && relFromDist(f) !== 'about/index.html').map(relFromDist),
  ...walkFiles(path.join(distDir, 'categories'), (n) => n === 'index.html').map(relFromDist),
  ...walkFiles(path.join(distDir, 'posts'), (n) => n === 'index.html').map(relFromDist),
  'search/index.html',
  'privacy/index.html',
  'cookies/index.html',
];
const unpairedViolations = [];
for (const rel of unpairedFiles) {
  const html = readDistHtml(rel);
  if (!html) continue;
  const h = parseHead(html);
  if (h.hreflangs.length > 0 || h.ogLocaleAltMatches.length > 0) {
    unpairedViolations.push(`${rel} (hreflangs=${h.hreflangs.length}, ogAlt=${h.ogLocaleAltMatches.length})`);
  }
}
check(
  unpairedViolations.length === 0,
  `Gate C unpaired routes emit zero hreflang/og:locale:alternate (${unpairedFiles.length} checked)`,
  unpairedViolations.slice(0, 8).join('; ') || 'clean',
);

console.log('\n==> Gate D: Dual-DOM Quarantine ([data-lang-en])');
const quarantineFiles = [...poemDetails, ...pubDetails, 'privacy/index.html', 'cookies/index.html'];
const quarantineExtra = [
  'poems/index.html',
  'publications/index.html',
  ...walkFiles(path.join(distDir, 'about'), (n, f) => n === 'index.html' && relFromDist(f) !== 'about/index.html').map(relFromDist),
  ...walkFiles(path.join(distDir, 'other-arts'), (n) => n === 'index.html').map(relFromDist),
];
const tagRe = /<([a-z0-9-]+)\b([^>]*\bdata-lang-en\b[^>]*)>/gi;
const quarantineIssues = [];
let totalLangEnTags = 0;

for (const rel of [...quarantineFiles, ...quarantineExtra]) {
  const html = readDistHtml(rel);
  if (!html) {
    quarantineIssues.push(`${rel}: missing file`);
    continue;
  }
  const matches = [...html.matchAll(tagRe)];
  if (quarantineFiles.includes(rel) && matches.length === 0) {
    quarantineIssues.push(`${rel}: expected >= 1 [data-lang-en] element`);
  }
  for (const m of matches) {
    totalLangEnTags++;
    const tag = m[1].toLowerCase();
    const attrs = m[2];
    const validTag = ALLOWED_LANG_EN_TAGS.has(tag);
    const hasLangEn = /\blang="en"/i.test(attrs);
    const hasNosnippet = /\bdata-nosnippet(?:\b|=)/i.test(attrs);
    const hasPfAttr = /\bdata-pagefind/i.test(attrs);
    if (!validTag || !hasLangEn || !hasNosnippet || hasPfAttr) {
      quarantineIssues.push(
        `${rel}: <${tag} ${attrs.trim().slice(0, 80)}> validTag=${validTag} lang=${hasLangEn} nosnippet=${hasNosnippet} pfAttr=${hasPfAttr}`,
      );
    }
  }
}
check(
  quarantineIssues.length === 0,
  `Gate D quarantine valid across ${quarantineFiles.length + quarantineExtra.length} bilingual pages`,
  quarantineIssues.slice(0, 8).join(' | ') || `${totalLangEnTags} [data-lang-en] tags verified`,
);

console.log('\n==> Gate E: Sitemap & Unified Search Index Hygiene');
const sitemap0Path = path.join(distDir, 'sitemap-0.xml');
const sitemap0 = existsSync(sitemap0Path) ? readFileSync(sitemap0Path, 'utf8') : '';
const sitemapPaths = new Set(
  [...sitemap0.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((m) => new URL(m[1]).pathname.replace(/\/+$/, '') || '/'),
);

const mustInclude = ['/', '/en', '/about', '/en/about', '/other-arts/photography', '/poems', '/publications', '/other-arts', '/search'];
const missingRequired = mustInclude.filter((p) => !sitemapPaths.has(p));
check(missingRequired.length === 0, 'Gate E sitemap includes required routes', missingRequired.join(', ') || `${sitemapPaths.size} total URLs`);

const sipnoSnap = JSON.parse(readFileSync(path.join(root, 'src', 'data', 'sipno-500px-snapshot.json'), 'utf8'));
const sipnoUris = (sipnoSnap.photos ?? []).map((p) => String(p.uri || '').replace(/\/+$/, ''));
const mustExclude = ['/contact', '/preview', '/thank-you', '/404', '/posts', '/privacy', '/cookies'];
const badIncluded = [
  ...mustExclude.filter((p) => sitemapPaths.has(p)),
  ...[...sitemapPaths].filter((p) => p.startsWith('/posts/')),
  ...sipnoUris.filter((p) => sitemapPaths.has(p)),
];
check(
  badIncluded.length === 0,
  'Gate E sitemap excludes /contact, /preview, /thank-you, /404, seeded /posts*, and 55 @Sipno details',
  badIncluded.slice(0, 10).join(', ') || 'all excluded cleanly',
);

check(!existsSync(path.join(distDir, 'pagefind')), 'Gate E retires dist/pagefind bundle');

const searchIdxPath = path.join(distDir, 'api', 'search-index.json');
const searchIdxEntries = existsSync(searchIdxPath)
  ? JSON.parse(readFileSync(searchIdxPath, 'utf8'))
  : null;
const bilingualValid =
  Array.isArray(searchIdxEntries) &&
  searchIdxEntries.length > 0 &&
  searchIdxEntries.every(
    (item) =>
      typeof item?.el?.title === 'string' &&
      item.el.title.length > 0 &&
      typeof item?.en?.title === 'string' &&
      item.en.title.length > 0,
  );
check(
  bilingualValid,
  'Gate E unified /api/search-index.json carries bilingual el + en fields in one index',
  Array.isArray(searchIdxEntries) ? `${searchIdxEntries.length} items` : 'missing',
);

const searchHtml = readDistHtml('search/index.html') ?? '';
check(
  searchHtml.length > 0 && !/data-search-payload/i.test(searchHtml),
  'Gate E dist/search/index.html omits duplicate inline data-search-payload JSON',
);

console.log('\n==> Gate F: Draft & Editorial Leak Scan');
const leakTerms = ['choris-titlo', 'Κατ’εχω', "Κατ'εχω", 'draft_ignore', 'AIU learns more'];
const scanFiles = walkFiles(distDir, (n) => /\.(html|xml|json)$/i.test(n));
const leaks = [];
for (const file of scanFiles) {
  const txt = readFileSync(file, 'utf8');
  for (const term of leakTerms) {
    if (txt.includes(term)) {
      leaks.push(`${relFromDist(file)} contains "${term}"`);
    }
  }
}
check(
  leaks.length === 0,
  `Gate F zero draft/editorial leaks across ${scanFiles.length} dist files`,
  leaks.slice(0, 10).join('; ') || 'clean',
);

console.log('\n------------------------------------------------------');
console.log(`SEO VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
if (failed > 0) {
  process.exitCode = 1;
}
