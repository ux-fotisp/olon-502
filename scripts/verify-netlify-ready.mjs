#!/usr/bin/env node
/**
 * Netlify Pre-Flight Transfer Readiness Audit (`npm run verify:netlify`)
 *
 * Verifies that `olon-502` is 100% ready to be transferred and deployed onto
 * any Netlify Free or Pro account with zero manual config fixes.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
let failures = 0;

function assertCheck(condition, label, fixHint = '') {
  if (condition) {
    console.log(`  [PASS] ${label}`);
  } else {
    failures++;
    console.error(`  [FAIL] ${label}${fixHint ? ` -> ${fixHint}` : ''}`);
  }
}

console.log('==> [1/4] Auditing netlify.toml & Git Hygiene...');

const tomlPath = path.join(root, 'netlify.toml');
assertCheck(existsSync(tomlPath), 'netlify.toml exists at repository root');

if (existsSync(tomlPath)) {
  const toml = readFileSync(tomlPath, 'utf8');
  assertCheck(
    toml.trimStart().startsWith('"$schema" = "https://open-api.netlify.com/netlify.schema.json"'),
    'netlify.toml declares official JSON schema on line 1',
  );
  assertCheck(toml.includes('publish = "dist"'), 'netlify.toml sets publish = "dist"');
  assertCheck(toml.includes('command = "npm run build"'), 'netlify.toml sets command = "npm run build"');
  assertCheck(!toml.includes('api.netlify.com/build_hooks/'), 'netlify.toml contains zero hardcoded secret build hooks');
}

const gitignorePath = path.join(root, '.gitignore');
if (existsSync(gitignorePath)) {
  const gi = readFileSync(gitignorePath, 'utf8');
  assertCheck(gi.includes('.netlify/'), '.gitignore excludes .netlify/ state folder');
  assertCheck(gi.includes('.env'), '.gitignore excludes local .env secrets');
  assertCheck(gi.includes('dist/'), '.gitignore excludes dist/ build output');
}

const astroConfigPath = path.join(root, 'astro.config.mjs');
if (existsSync(astroConfigPath)) {
  const astroConfig = readFileSync(astroConfigPath, 'utf8');
  assertCheck(
    /format\s*:\s*['"]file['"]/.test(astroConfig) && /trailingSlash\s*:\s*['"]never['"]/.test(astroConfig),
    "astro.config.mjs sets build.format = 'file' and trailingSlash = 'never'",
  );
}

console.log('\n==> [2/4] Auditing Built Static Output (`dist/`) & Unified Search Index...');

function resolveBuiltRouteFile(routePath) {
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  const candidates =
    clean === ''
      ? [path.join(root, 'dist', 'index.html')]
      : [
          path.join(root, 'dist', `${clean}.html`),
          path.join(root, 'dist', clean, 'index.html'),
        ];
  return candidates.find((p) => existsSync(p) && statSync(p).size > 0) ?? null;
}

const requiredRoutes = [
  '/',
  '/about',
  '/about/olon',
  '/about/origin-philosophy',
  '/press',
  '/en/press',
  '/privacy',
  '/cookies',
  '/terms',
  '/poems',
  '/publications',
  '/other-arts',
  '/contact',
  '/search',
  '/categories',
  '/404',
];

for (const route of requiredRoutes) {
  const resolved = resolveBuiltRouteFile(route);
  assertCheck(
    Boolean(resolved),
    `${route} built and non-empty${resolved ? ` (${path.relative(root, resolved).replace(/\\/g, '/')})` : ''}`,
    'Run `npm run build` first.',
  );
}

const requiredDistFiles = [
  'dist/__forms.html',
  'dist/rss.xml',
  'dist/robots.txt',
  'dist/sitemap-index.xml',
  'dist/api/search-index.json',
  'dist/.well-known/tdmrep.json',
  'dist/og/default.png',
  'dist/og/index.png',
  'dist/og/en.png',
  'dist/og/press.png',
  'dist/og/en/press.png',
  'dist/og/poems/eterofotoi-ilioi.png',
  'dist/og/poems/proi-on.png',
];

for (const rel of requiredDistFiles) {
  const full = path.join(root, rel);
  const ok = existsSync(full) && statSync(full).size > 0;
  assertCheck(ok, `${rel} generated and non-empty`, 'Run `npm run build` first.');
}

assertCheck(
  !existsSync(path.join(root, 'dist', 'pagefind')),
  'dist/pagefind/ retired (zero Pagefind WASM artifacts)',
);
assertCheck(
  !existsSync(path.join(root, 'dist', 'posts')),
  'dist/posts/ omitted from static build output',
);

if (existsSync(tomlPath)) {
  const toml = readFileSync(tomlPath, 'utf8');
  const hasPostsIndexRedirect = /\[\[redirects\]\][\s\S]*?from\s*=\s*"\/posts"[\s\S]*?to\s*=\s*"\/publications"[\s\S]*?status\s*=\s*301/.test(toml);
  const hasPostsSlugRedirect = /\[\[redirects\]\][\s\S]*?from\s*=\s*"\/posts\/:slug"[\s\S]*?to\s*=\s*"\/publications\/:slug"[\s\S]*?status\s*=\s*301/.test(toml);
  assertCheck(hasPostsIndexRedirect, 'netlify.toml redirects /posts -> /publications (301)');
  assertCheck(hasPostsSlugRedirect, 'netlify.toml redirects /posts/:slug -> /publications/:slug (301)');
  assertCheck(
    /TDM-Reservation\s*=\s*"1"/.test(toml) && /TDM-Policy\s*=\s*"https:\/\/olon502\.gr\/terms"/.test(toml),
    'netlify.toml emits TDM-Reservation="1" and TDM-Policy headers',
  );
}

const tdmRepPath = path.join(root, 'dist', '.well-known', 'tdmrep.json');
if (existsSync(tdmRepPath)) {
  try {
    const parsedTdm = JSON.parse(readFileSync(tdmRepPath, 'utf8'));
    const ok =
      Array.isArray(parsedTdm) &&
      parsedTdm.length > 0 &&
      parsedTdm[0]['tdm-reservation'] === 1 &&
      typeof parsedTdm[0]['tdm-policy'] === 'string';
    assertCheck(ok, 'dist/.well-known/tdmrep.json is bare JSON array with strict integer tdm-reservation=1');
  } catch (err) {
    assertCheck(false, 'dist/.well-known/tdmrep.json valid JSON', err instanceof Error ? err.message : String(err));
  }
}

const formsSkeletonPath = path.join(root, 'dist', '__forms.html');
if (existsSync(formsSkeletonPath)) {
  const formsHtml = readFileSync(formsSkeletonPath, 'utf8');
  assertCheck(
    formsHtml.includes('name="quiet-dispatch"') &&
      formsHtml.includes('name="olon-contact"') &&
      formsHtml.includes('data-netlify="true"'),
    'dist/__forms.html registers Netlify Forms "quiet-dispatch" and "olon-contact" for deploy-time parser',
  );
}

console.log('\n==> [3/4] Auditing Netlify Serverless Draft Preview Bundle (`.netlify/v1/`)...');

const netlifyConfigV1 = path.join(root, '.netlify', 'v1', 'config.json');
const netlifySsrFnDir = path.join(root, '.netlify', 'v1', 'functions', 'ssr');
assertCheck(existsSync(netlifyConfigV1), '.netlify/v1/config.json emitted by @astrojs/netlify');
assertCheck(existsSync(netlifySsrFnDir), '.netlify/v1/functions/ssr bundle emitted for on-demand /preview');

console.log('\n==> [4/4] Auditing Portable Headless WordPress Bundles...');

const pluginEntry = path.join(root, 'wordpress', 'plugins', 'cms-502-core', 'cms-502-core.php');
const themeEntry = path.join(root, 'wordpress', 'themes', 'cms-502-headless', 'style.css');
assertCheck(existsSync(pluginEntry), 'wordpress/plugins/cms-502-core source ready');
assertCheck(existsSync(themeEntry), 'wordpress/themes/cms-502-headless source ready');

console.log('\n==> [Docs] Documentation canon (README + AGENTS.md + 9 docs files)...');
const canonDocs = ['ATOMIC_CATALOG.md','BACKEND_ARCHITECTURE.md','CONTACT_FORM_SETUP.md','DESIGN_SYSTEM.md','FEATURE_MAP.md','FRONTEND_ARCHITECTURE.md','PROJECT_ROADMAP.md','QA_TESTING.md','SECURITY_GDPR.md'];
const docsPath = path.join(root, 'docs');
const docsNow = existsSync(docsPath) ? readdirSync(docsPath).filter((n) => n.toLowerCase().endsWith('.md')).sort() : [];
assertCheck(
  JSON.stringify(docsNow) === JSON.stringify([...canonDocs].sort()),
  'Documentation canon: docs/ holds exactly the 9 canonical files',
  docsNow.join(', '),
);
const retiredNames = ['DESIGN_SYSTEM_AND_FRONTEND.md','GDPR_AND_DAVE_R_FRONTEND.md','OPERATIONS_AND_SECURITY.md','FIGMA_PROJECT_SYNC.md'];
const staleDocRefs = [];
for (const f of ['README.md', 'AGENTS.md', ...canonDocs.map((n) => 'docs/' + n)]) {
  const fp = path.join(root, f);
  if (!existsSync(fp)) continue;
  const text = readFileSync(fp, 'utf8');
  for (const r of retiredNames) if (text.includes(r)) staleDocRefs.push(f + ' -> ' + r);
}
assertCheck(staleDocRefs.length === 0, 'Documentation canon: no references to retired doc filenames', staleDocRefs.join('; '));

if (failures > 0) {
  console.error(`\nNETLIFY PRE-FLIGHT FAILED (${failures} issue(s) found).`);
  process.exit(1);
}

console.log('\nNETLIFY PRE-FLIGHT PASSED: Project is 100% ready for Netlify transfer & deployment!');
