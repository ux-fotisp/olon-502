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

console.log('\n==> [2/4] Auditing Built Static Output (`dist/`) & Unified Search Index...');

const requiredDistFiles = [
  'dist/index.html',
  'dist/about/index.html',
  'dist/about/olon/index.html',
  'dist/about/origin-philosophy/index.html',
  'dist/privacy/index.html',
  'dist/cookies/index.html',
  'dist/posts/index.html',
  'dist/poems/index.html',
  'dist/publications/index.html',
  'dist/other-arts/index.html',
  'dist/contact/index.html',
  'dist/search/index.html',
  'dist/categories/index.html',
  'dist/404.html',
  'dist/__forms.html',
  'dist/rss.xml',
  'dist/robots.txt',
  'dist/sitemap-index.xml',
  'dist/api/search-index.json',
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
