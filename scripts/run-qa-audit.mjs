#!/usr/bin/env node
/**
 * Comprehensive Automated Content, i18n, Link, Structured Data & Asset Budget QA Auditor
 * Runs against C:\Users\fotis\Projects\wp-jamstack-cms-502 (post `npm run build`).
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const srcDir = path.join(root, 'src');

const report = {
  passed: 0,
  failed: 0,
  warnings: [],
  errors: [],
  metrics: {},
};

function check(cond, label, detail = '') {
  if (cond) {
    report.passed++;
    console.log(`  [PASS] ${label}${detail ? ` — ${detail}` : ''}`);
  } else {
    report.failed++;
    const msg = `${label}${detail ? ` — ${detail}` : ''}`;
    report.errors.push(msg);
    console.error(`  [FAIL] ${msg}`);
  }
}

function walkFiles(dir, extFilter = null) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, extFilter));
    } else if (!extFilter || extFilter(entry.name, full)) {
      out.push(full);
    }
  }
  return out;
}

function flattenKeys(obj, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenKeys(v, key));
    } else {
      out[key] = v;
    }
  }
  return out;
}

console.log('\n======================================================');
console.log('PHASE 1: CONTENT, BILINGUAL i18n, LINKS & SCHEMA AUDIT');
console.log('======================================================');

// 1. i18n JSON Parity
const enJson = JSON.parse(readFileSync(path.join(srcDir, 'i18n', 'en.json'), 'utf8'));
const elJson = JSON.parse(readFileSync(path.join(srcDir, 'i18n', 'el.json'), 'utf8'));
const enFlat = flattenKeys(enJson);
const elFlat = flattenKeys(elJson);

const missingInEl = Object.keys(enFlat).filter((k) => !(k in elFlat));
const missingInEn = Object.keys(elFlat).filter((k) => !(k in enFlat));
const emptyEn = Object.keys(enFlat).filter((k) => typeof enFlat[k] !== 'string' || !enFlat[k].trim());
const emptyEl = Object.keys(elFlat).filter((k) => typeof elFlat[k] !== 'string' || !elFlat[k].trim());

check(missingInEl.length === 0, 'en.json -> el.json key parity', `${Object.keys(enFlat).length} keys, missing: ${missingInEl.join(', ') || 'none'}`);
check(missingInEn.length === 0, 'el.json -> en.json key parity', `${Object.keys(elFlat).length} keys, missing: ${missingInEn.join(', ') || 'none'}`);
check(emptyEn.length === 0 && emptyEl.length === 0, 'Zero empty i18n dictionary strings');

// Scan all .astro files for data-i18n* attributes
const astroFiles = walkFiles(srcDir, (name) => name.endsWith('.astro'));
const usedI18nKeys = new Set();
const missingKeysUsed = [];
const attrRegex = /data-i18n(?:-[a-z-]+)?="([^"]+)"/g;

for (const file of astroFiles) {
  const content = readFileSync(file, 'utf8');
  let m;
  while ((m = attrRegex.exec(content)) !== null) {
    const key = m[1];
    usedI18nKeys.add(key);
    if (!(key in enFlat) || !(key in elFlat)) {
      missingKeysUsed.push(`${path.relative(root, file)} -> "${key}"`);
    }
  }
}
check(
  missingKeysUsed.length === 0,
  'All data-i18n* attributes resolve in both en.json and el.json',
  `${usedI18nKeys.size} distinct keys checked across ${astroFiles.length} .astro files`,
);

// 2. Search index & cross-reference validation
const searchIdxPath = path.join(distDir, 'api', 'search-index.json');
check(existsSync(searchIdxPath), 'dist/api/search-index.json exists');
const searchIdx = existsSync(searchIdxPath) ? JSON.parse(readFileSync(searchIdxPath, 'utf8')) : [];
check(Array.isArray(searchIdx) && searchIdx.length >= 16, 'Unified search index populated', `${searchIdx.length} items`);

function resolveDistTarget(refPath) {
  const clean = refPath.split('#')[0].split('?')[0];
  if (!clean || clean === '/') return path.join(distDir, 'index.html');
  const rel = clean.replace(/^\//, '');
  const direct = path.join(distDir, rel);
  const idx = path.join(distDir, rel, 'index.html');
  const htmlExt = path.join(distDir, `${rel}.html`);
  if (existsSync(direct) && statSync(direct).isFile()) return direct;
  if (existsSync(idx) && statSync(idx).isFile()) return idx;
  if (existsSync(htmlExt) && statSync(htmlExt).isFile()) return htmlExt;
  return null;
}

const badSearchItems = [];
for (const item of searchIdx) {
  if (!item?.el?.title || !item?.en?.title || !item?.uri) {
    badSearchItems.push(item?.id || 'unknown');
  }
  if (!resolveDistTarget(item.uri)) {
    badSearchItems.push(`${item.id} (missing HTML at ${item.uri})`);
  }
}
check(badSearchItems.length === 0, 'All search index URIs resolve to built HTML pages', badSearchItems.join('; ') || 'all resolved');

// Validate catalog cross-references via regex/TS parsing or direct inspection of dist HTML
const htmlFiles = walkFiles(distDir, (name) => name.endsWith('.html'));
report.metrics.htmlCount = htmlFiles.length;
check(htmlFiles.length >= 30, 'Built HTML page count', `${htmlFiles.length} HTML files in dist/`);

const brokenRefs = [];
const jsonLdErrors = [];
let jsonLdCount = 0;
const navViolations = [];
let hasPopupMenuCount = 0;

const pagefindAttrRefs = [];
const inlineSearchPayloadRefs = [];

for (const file of htmlFiles) {
  const relFile = path.relative(distDir, file);
  const html = readFileSync(file, 'utf8');

  if (/\bdata-pagefind/i.test(html)) {
    pagefindAttrRefs.push(relFile);
  }
  if (/data-search-payload/i.test(html)) {
    inlineSearchPayloadRefs.push(relFile);
  }

  // Check internal href/src starting with "/" (skip root-only form actions if exact '/')
  const urlMatches = html.matchAll(/(?:href|src)="(\/[^"]*)"/g);
  for (const m of urlMatches) {
    const target = m[1];
    // Ignore protocol-relative // or template/SSR-only /preview
    if (target.startsWith('//') || target.startsWith('/preview')) continue;
    const resolved = resolveDistTarget(target);
    if (!resolved) {
      brokenRefs.push(`${relFile} -> ${target}`);
    }
  }

  // Check JSON-LD validity
  const ldMatches = html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g);
  for (const m of ldMatches) {
    jsonLdCount++;
    try {
      const parsed = JSON.parse(m[1]);
      if (!parsed['@context'] || !parsed['@type']) {
        jsonLdErrors.push(`${relFile} missing @context or @type`);
      }
    } catch (e) {
      jsonLdErrors.push(`${relFile}: ${e.message}`);
    }
  }

  // Check primary nav 6-item invariant & zero aria-haspopup="menu" on non-__forms HTML pages
  if (!relFile.endsWith('__forms.html')) {
    if (html.includes('aria-haspopup="menu"')) {
      hasPopupMenuCount++;
    }
    const navMatch = html.match(/<nav[^>]*aria-label="Primary"[^>]*>([\s\S]*?)<\/nav>/);
    if (navMatch) {
      const orbitNodes = [...navMatch[1].matchAll(/class="[^"]*\bradial-node\b[^"]*"/g)];
      const hasSearchBelowPhi = navMatch[1].includes('href="/search"');
      const hasContactBelowPhi =
        navMatch[1].includes('href="/about#contact"') ||
        navMatch[1].includes('href="/en/about#contact"');
      if (orbitNodes.length !== 5 || !hasSearchBelowPhi || !hasContactBelowPhi) {
        navViolations.push(
          `${relFile}: orbitNodes=${orbitNodes.length}, search=${hasSearchBelowPhi}, contact=${hasContactBelowPhi}`,
        );
      }
    } else {
      navViolations.push(`${relFile} missing <nav aria-label="Primary">`);
    }
  }
}

check(brokenRefs.length === 0, 'Zero broken internal links, images, CSS, or JS references across dist/', brokenRefs.slice(0, 10).join(' | ') || `${htmlFiles.length} HTML files clean`);
check(jsonLdErrors.length === 0 && jsonLdCount > 0, 'Valid JSON-LD structured data blocks', `${jsonLdCount} blocks parsed cleanly`);
check(navViolations.length === 0, 'All pages enforce 5 orbital nodes + Search/Contact below Φ', navViolations.slice(0, 5).join('; ') || '100% compliant');
check(hasPopupMenuCount === 0, 'Zero dropdown menu triggers (`aria-haspopup="menu"` = 0)');
check(!existsSync(path.join(distDir, 'pagefind')), 'Zero retired Pagefind bundle files in dist/');
check(
  pagefindAttrRefs.length === 0 && inlineSearchPayloadRefs.length === 0,
  'Zero data-pagefind* or inline data-search-payload attributes in built HTML',
  [...pagefindAttrRefs, ...inlineSearchPayloadRefs].slice(0, 8).join(', ') || 'clean',
);

// RSS, Sitemap, Robots
const rssXml = readFileSync(path.join(distDir, 'rss.xml'), 'utf8');
const rssItems = (rssXml.match(/<item>/g) || []).length;
check(rssXml.includes('<rss') && rssItems >= 6, 'dist/rss.xml valid with items', `${rssItems} <item> entries`);

const sitemapIndex = readFileSync(path.join(distDir, 'sitemap-index.xml'), 'utf8');
const sitemap0Path = path.join(distDir, 'sitemap-0.xml');
const sitemap0 = existsSync(sitemap0Path) ? readFileSync(sitemap0Path, 'utf8') : '';
const requiredSitemapRoutes = ['/en', '/en/about', '/press', '/en/press', '/poems', '/publications', '/other-arts', '/about', '/search'];
const missingFromSitemap = requiredSitemapRoutes.filter((r) => !sitemap0.includes(r));
check(
  sitemapIndex.includes('<sitemapindex') && missingFromSitemap.length === 0,
  'Sitemap covers all primary IA routes',
  missingFromSitemap.length ? `Missing: ${missingFromSitemap.join(', ')}` : `${(sitemap0.match(/<url>/g) || []).length} URLs indexed`,
);

console.log('\n======================================================');
console.log('PHASE 2: LOADING, ASSET BUDGETS & CLS ATTRIBUTE AUDIT');
console.log('======================================================');

function summarizeSizes(files) {
  const sizes = files.map((f) => ({ name: path.relative(distDir, f), bytes: statSync(f).size }));
  const total = sizes.reduce((acc, s) => acc + s.bytes, 0);
  const max = sizes.reduce((a, b) => (b.bytes > a.bytes ? b : a), { name: '-', bytes: 0 });
  return { count: sizes.length, totalKB: (total / 1024).toFixed(1), maxName: max.name, maxKB: (max.bytes / 1024).toFixed(1), items: sizes };
}

const cssSummary = summarizeSizes(walkFiles(path.join(distDir, '_astro'), (n) => n.endsWith('.css')));
const jsSummary = summarizeSizes(walkFiles(path.join(distDir, '_astro'), (n) => n.endsWith('.js')));
const woff2Summary = summarizeSizes(walkFiles(path.join(distDir, '_astro'), (n) => n.endsWith('.woff2')));
const photoSvgs = walkFiles(path.join(distDir, 'media', 'photography'), (n) => n.endsWith('.svg'));
const craftSvgs = existsSync(path.join(distDir, 'media', 'crafts'))
  ? walkFiles(path.join(distDir, 'media', 'crafts'), (n) => n.endsWith('.svg'))
  : [];
const svgSummary = summarizeSizes([...photoSvgs, ...craftSvgs, path.join(distDir, 'favicon.svg')]);
const searchIndexBuf = existsSync(searchIdxPath) ? readFileSync(searchIdxPath) : Buffer.alloc(0);
const searchIndexSummary = {
  items: searchIdx.length,
  rawKB: (searchIndexBuf.length / 1024).toFixed(1),
  gzipKB: (gzipSync(searchIndexBuf, { level: 6 }).length / 1024).toFixed(1),
};
const ogPngSummary = summarizeSizes(walkFiles(path.join(distDir, 'og'), (n) => n.endsWith('.png')));
report.metrics.assets = { cssSummary, jsSummary, woff2Summary, svgSummary, searchIndexSummary, ogPngSummary };

console.log(`  HTML pages: ${htmlFiles.length} files`);
console.log(`  CSS bundles: ${cssSummary.count} files, total ${cssSummary.totalKB} KB (largest: ${cssSummary.maxName} = ${cssSummary.maxKB} KB)`);
console.log(`  JS bundles: ${jsSummary.count} files, total ${jsSummary.totalKB} KB (largest: ${jsSummary.maxName} = ${jsSummary.maxKB} KB)`);
console.log(`  WOFF2 fonts: ${woff2Summary.count} files, total ${woff2Summary.totalKB} KB (largest: ${woff2Summary.maxName} = ${woff2Summary.maxKB} KB)`);
console.log(`  SVG media/icons: ${svgSummary.count} files, total ${svgSummary.totalKB} KB (largest: ${svgSummary.maxName} = ${svgSummary.maxKB} KB)`);
console.log(`  OG PNG cards: ${ogPngSummary.count} files, total ${ogPngSummary.totalKB} KB (largest: ${ogPngSummary.maxName} = ${ogPngSummary.maxKB} KB)`);
console.log(`  Unified search index: ${searchIndexSummary.items} items, raw ${searchIndexSummary.rawKB} KB, gzip ${searchIndexSummary.gzipKB} KB`);

const greekFonts = woff2Summary.items.filter((x) => x.name.includes('greek'));
const latinFonts = woff2Summary.items.filter((x) => x.name.includes('latin'));
check(
  greekFonts.length >= 4 && latinFonts.length >= 4,
  'Self-hosted GFS Neohellenic Greek + Latin WOFF2 subsets emitted (400/400i/700/700i)',
  `Greek: ${greekFonts.length}, Latin: ${latinFonts.length}`,
);

const oversizedSvgs = svgSummary.items.filter((x) => x.bytes > 8192);
check(oversizedSvgs.length === 0, 'All SVG plates & icons strictly lightweight (< 8 KB)', `max SVG: ${svgSummary.maxKB} KB`);

// Check CLS / lazy attributes on /other-arts
const otherArtsTarget = resolveDistTarget('/other-arts');
const otherArtsHtml = otherArtsTarget ? readFileSync(otherArtsTarget, 'utf8') : '';
const otherArtsImgs = [...otherArtsHtml.matchAll(/<img\b([^>]+)>/g)].map((m) => m[1]);
const clsOk = otherArtsImgs.length >= 4 && otherArtsImgs.every(
  (attrs) => attrs.includes('loading="lazy"') && attrs.includes('decoding="async"') && /width="\d+"/.test(attrs) && /height="\d+"/.test(attrs),
);
check(clsOk, '/other-arts images declare loading="lazy", decoding="async", width, and height', `${otherArtsImgs.length} photographs audited`);

// Check public/_headers (Cloudflare Workers Static Assets)
const cfHeaders = readFileSync(path.join(root, 'public', '_headers'), 'utf8');
check(
  cfHeaders.includes('/_astro/*') &&
    cfHeaders.includes('Cache-Control: public, max-age=31536000, immutable') &&
    cfHeaders.includes('X-Content-Type-Options: nosniff'),
  'public/_headers configures immutable caching & security headers',
);


console.log('\n======================================================');
console.log('PHASE 3: DOCUMENTATION CANON (README + AGENTS.md + 9 docs files)');
console.log('======================================================');

const CANON_DOCS = [
  'ATOMIC_CATALOG.md',
  'BACKEND_ARCHITECTURE.md',
  'CONTACT_FORM_SETUP.md',
  'DESIGN_SYSTEM.md',
  'FEATURE_MAP.md',
  'FRONTEND_ARCHITECTURE.md',
  'PROJECT_ROADMAP.md',
  'QA_TESTING.md',
  'SECURITY_GDPR.md',
];
const RETIRED_DOCS = [
  'DESIGN_SYSTEM_AND_FRONTEND.md',
  'GDPR_AND_DAVE_R_FRONTEND.md',
  'OPERATIONS_AND_SECURITY.md',
  'FIGMA_PROJECT_SYNC.md',
  'CONTENT_MODEL_AND_BACKEND.md',
  'BACKEND_QA_AUDIT.md',
  'LOCAL_AND_NETLIFY_TRANSFER_GUIDE.md',
];
const docsDir = path.join(root, 'docs');
const docsFound = existsSync(docsDir)
  ? readdirSync(docsDir).filter((n) => n.toLowerCase().endsWith('.md')).sort()
  : [];
check(
  JSON.stringify(docsFound) === JSON.stringify([...CANON_DOCS].sort()),
  'docs/ contains exactly the 9 canonical .md files',
  docsFound.join(', '),
);

const rootMd = readdirSync(root).filter((n) => n.toLowerCase().endsWith('.md')).sort();
check(
  JSON.stringify(rootMd) === JSON.stringify(['AGENTS.md', 'README.md']),
  'Repository root contains only README.md and AGENTS.md as markdown',
  rootMd.join(', '),
);

const activeDocs = [path.join(root, 'README.md'), path.join(root, 'AGENTS.md'), ...CANON_DOCS.map((n) => path.join(docsDir, n))].filter((p) => existsSync(p));
const staleRefs = [];
for (const file of activeDocs) {
  const text = readFileSync(file, 'utf8');
  for (const name of [...RETIRED_DOCS, 'docs/ARCHITECTURE.md', '(./ARCHITECTURE.md)']) {
    if (text.includes(name)) staleRefs.push(path.basename(file) + ' -> ' + name);
  }
}
check(staleRefs.length === 0, 'No active doc references a retired documentation filename', staleRefs.join('; ') || 'clean');

console.log('\n------------------------------------------------------');
console.log(`QA SCRIPT SUMMARY: ${report.passed} PASSED, ${report.failed} FAILED`);
if (report.failed > 0) {
  process.exitCode = 1;
}
