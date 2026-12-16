#!/usr/bin/env node
/**
 * Netlify Pre-Flight Transfer Readiness Audit (`npm run verify:netlify`)
 *
 * Verifies that `olon-502` is 100% ready to be transferred and deployed onto
 * any Netlify Free or Pro account with zero manual config fixes.
 */

import { existsSync, readFileSync, statSync } from 'node:fs';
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

console.log('\n==> [2/4] Auditing Built Static Output (`dist/`) & Pagefind Index...');

const requiredDistFiles = [
  'dist/index.html',
  'dist/about/index.html',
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
  'dist/pagefind/pagefind.js',
];

for (const rel of requiredDistFiles) {
  const full = path.join(root, rel);
  const ok = existsSync(full) && statSync(full).size > 0;
  assertCheck(ok, `${rel} generated and non-empty`, 'Run `npm run build` first.');
}

const formsSkeletonPath = path.join(root, 'dist', '__forms.html');
if (existsSync(formsSkeletonPath)) {
  const formsHtml = readFileSync(formsSkeletonPath, 'utf8');
  assertCheck(
    formsHtml.includes('name="quiet-dispatch"') && formsHtml.includes('data-netlify="true"'),
    'dist/__forms.html registers Netlify Form "quiet-dispatch" for deploy-time parser',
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

if (failures > 0) {
  console.error(`\nNETLIFY PRE-FLIGHT FAILED (${failures} issue(s) found).`);
  process.exit(1);
}

console.log('\nNETLIFY PRE-FLIGHT PASSED: Project is 100% ready for Netlify transfer & deployment!');
