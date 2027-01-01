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
  const direct = path.join(distDir, relPath);
  if (existsSync(direct)) return readFileSync(direct, 'utf8');
  if (relPath.endsWith('/index.html')) {
    const fileVariant = path.join(distDir, relPath.replace(/\/index\.html$/, '.html'));
    if (existsSync(fileVariant)) return readFileSync(fileVariant, 'utf8');
  } else if (relPath.endsWith('.html') && relPath !== 'index.html' && relPath !== '404.html') {
    const dirVariant = path.join(distDir, relPath.replace(/\.html$/, ''), 'index.html');
    if (existsSync(dirVariant)) return readFileSync(dirVariant, 'utf8');
  }
  return null;
}

function listHtmlFilesIn(subdir, excludeRel = new Set()) {
  return walkFiles(path.join(distDir, subdir), (n) => n.endsWith('.html'))
    .map(relFromDist)
    .filter((rel) => !excludeRel.has(rel));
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
const poemDetails = listHtmlFilesIn('poems', new Set(['poems/index.html', 'poems.html']));
const pubDetails = listHtmlFilesIn('publications', new Set(['publications/index.html', 'publications.html']));
const gateAFiles = ['index.html', 'about/index.html', 'press/index.html', 'poems/index.html', 'publications/index.html', ...poemDetails, ...pubDetails];
const mdxBackedFiles = new Set(['about/index.html', 'press/index.html', ...poemDetails, ...pubDetails]);

for (const rel of gateAFiles) {
  const html = readDistHtml(rel);
  if (!html) {
    check(false, `Gate A: ${rel} exists`);
    continue;
  }
  const h = parseHead(html);
  const lenOk = !mdxBackedFiles.has(rel) || h.description.length <= 160;
  const canonicalClean = Boolean(h.canonical && !/\.html(?:[?#]|$)/i.test(h.canonical));
  const ok =
    h.lang === 'el' &&
    h.ogLocale === 'el_GR' &&
    GREEK_RE.test(h.title) &&
    h.description.length > 0 &&
    GREEK_RE.test(h.description) &&
    lenOk &&
    canonicalClean;
  check(
    ok,
    `Gate A: ${rel}`,
    ok
      ? `lang=${h.lang}, og=${h.ogLocale}, descLen=${h.description.length}, canonical=${h.canonical}`
      : `lang=${h.lang}, og=${h.ogLocale}, title="${h.title}", descLen=${h.description.length}, canonical=${h.canonical}`,
  );
}

console.log('\n==> Gate B: English Landing Parity');
for (const rel of ['en/index.html', 'en/about/index.html', 'en/press/index.html']) {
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
  ['press/index.html', 'en/press/index.html'],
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
  ...listHtmlFilesIn('other-arts'),
  ...listHtmlFilesIn('about', new Set(['about/index.html', 'about.html'])),
  ...listHtmlFilesIn('categories'),
  'search/index.html',
  'privacy/index.html',
  'cookies/index.html',
  'terms/index.html',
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

const allDistHtmlFiles = walkFiles(distDir, (n) => n.endsWith('.html'));
const htmlCanonicalLeaks = [];
for (const file of allDistHtmlFiles) {
  const rel = relFromDist(file);
  if (rel === '__forms.html') continue;
  const h = parseHead(readFileSync(file, 'utf8'));
  if (h.canonical && /\.html(?:[?#]|$)/i.test(h.canonical)) {
    htmlCanonicalLeaks.push(`${rel} canonical=${h.canonical}`);
  }
  for (const alt of h.hreflangs) {
    if (/\.html(?:[?#]|$)/i.test(alt.href)) {
      htmlCanonicalLeaks.push(`${rel} hreflang(${alt.hreflang})=${alt.href}`);
    }
  }
}
check(
  htmlCanonicalLeaks.length === 0,
  `Gate C zero .html canonical/hreflang leaks across ${allDistHtmlFiles.length} HTML files`,
  htmlCanonicalLeaks.slice(0, 8).join('; ') || 'clean',
);

console.log('\n==> Gate D: Dual-DOM Quarantine ([data-lang-en])');
const quarantineFiles = [...poemDetails, ...pubDetails, 'privacy/index.html', 'cookies/index.html', 'terms/index.html'];
const quarantineExtra = [
  'poems/index.html',
  'publications/index.html',
  'other-arts/index.html',
  ...listHtmlFilesIn('about', new Set(['about/index.html', 'about.html'])),
  ...listHtmlFilesIn('other-arts'),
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

const mustInclude = ['/', '/en', '/about', '/en/about', '/press', '/en/press', '/other-arts/photography', '/poems', '/publications', '/other-arts', '/search'];
const missingRequired = mustInclude.filter((p) => !sitemapPaths.has(p));
check(missingRequired.length === 0, 'Gate E sitemap includes required routes', missingRequired.join(', ') || `${sitemapPaths.size} total URLs`);

const sipnoSnap = JSON.parse(readFileSync(path.join(root, 'src', 'data', 'sipno-500px-snapshot.json'), 'utf8'));
const sipnoUris = (sipnoSnap.photos ?? []).map((p) => String(p.uri || '').replace(/\/+$/, ''));
const mustExclude = ['/contact', '/preview', '/thank-you', '/404', '/posts', '/privacy', '/cookies', '/terms'];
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
check(!existsSync(path.join(distDir, 'posts')), 'Gate E confirms dist/posts/ is absent from build output');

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

const excludedFromSearch = new Set(['/press', '/en/press', '/privacy', '/cookies', '/terms']);
const searchExclusionLeaks = Array.isArray(searchIdxEntries)
  ? searchIdxEntries
      .map((item) => String(item?.uri || '').replace(/\/+$/, '') || '/')
      .filter((uri) => excludedFromSearch.has(uri))
  : ['missing-index'];
check(
  searchExclusionLeaks.length === 0,
  'Gate E /api/search-index.json excludes /press, /en/press, and legal routes',
  searchExclusionLeaks.join(', ') || 'excluded cleanly',
);

const searchHtml = readDistHtml('search/index.html') ?? '';
check(
  searchHtml.length > 0 && !/data-search-payload/i.test(searchHtml),
  'Gate E dist/search/index.html omits duplicate inline data-search-payload JSON',
);

const homeHtmlForTdm = readDistHtml('index.html') ?? '';
check(
  /<meta\s+name="tdm-reservation"\s+content="1"/i.test(homeHtmlForTdm),
  'Gate E HTML emits <meta name="tdm-reservation" content="1">',
);
const robotsTxtPath = path.join(distDir, 'robots.txt');
const robotsTxt = existsSync(robotsTxtPath) ? readFileSync(robotsTxtPath, 'utf8') : '';
const robotsPolicyValid =
  process.env.CF_NON_PROD === 'true'
    ? /^User-agent: \*\s*\nDisallow: \/$/m.test(robotsTxt)
    : robotsTxt.includes('User-agent: GPTBot') && robotsTxt.includes('Content-Usage: train-ai=n, search=y');
check(
  robotsPolicyValid,
  process.env.CF_NON_PROD === 'true'
    ? 'Gate E robots.txt blocks crawling on non-production builds'
    : 'Gate E robots.txt declares AI training opt-out and lowercase AIPREF Content-Usage',
);

const ogPngFiles = walkFiles(path.join(distDir, 'og'), (n) => n.endsWith('.png'));
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const badOgPngs = [];
for (const file of ogPngFiles) {
  const buf = readFileSync(file);
  const validSig = buf.length > 24 && buf.subarray(0, 8).equals(PNG_SIG);
  const width = validSig ? buf.readUInt32BE(16) : 0;
  const height = validSig ? buf.readUInt32BE(20) : 0;
  if (!validSig || width !== 1200 || height !== 630) {
    badOgPngs.push(`${relFromDist(file)} (${width}x${height})`);
  }
}
check(
  ogPngFiles.length >= 20 && badOgPngs.length === 0,
  `Gate E generates valid 1200x630 monochrome OG PNGs (${ogPngFiles.length} cards)`,
  badOgPngs.slice(0, 8).join('; ') || 'all 1200x630',
);

const missingOgMeta = [];
for (const file of allDistHtmlFiles) {
  const rel = relFromDist(file);
  if (rel === '__forms.html') continue;
  const html = readFileSync(file, 'utf8');
  const ogImg = (html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i) || [null, ''])[1];
  const twImg = (html.match(/<meta\s+name="twitter:image"\s+content="([^"]+)"/i) || [null, ''])[1];
  if (!ogImg || !twImg || !/^https?:\/\//i.test(ogImg)) {
    missingOgMeta.push(`${rel} (og=${ogImg || 'missing'}, tw=${twImg || 'missing'})`);
    continue;
  }
  const ogPath = new URL(ogImg).pathname;
  if (ogPath.startsWith('/og/') && !existsSync(path.join(distDir, ogPath.replace(/^\//, '')))) {
    missingOgMeta.push(`${rel} -> missing ${ogPath}`);
  }
}
check(
  missingOgMeta.length === 0,
  `Gate E all HTML pages emit resolvable og:image & twitter:image (${allDistHtmlFiles.length - 1} checked)`,
  missingOgMeta.slice(0, 8).join('; ') || 'clean',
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
