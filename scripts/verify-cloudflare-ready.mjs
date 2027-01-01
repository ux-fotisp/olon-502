#!/usr/bin/env node
/**
 * Cloudflare Workers + Static Assets Pre-Flight Audit (`npm run verify:cloudflare`)
 *
 * Enforces strict $0 Free-tier, ASSETS-only binding, zero-form, and runtime bundle invariants:
 *   1. wrangler.jsonc declares strictly ASSETS binding (zero send_email/EMAIL, zero KV, zero Images, no account/zone ID)
 *   2. public/_headers, public/_redirects, public/.assetsignore, netlify.toml redirect stub
 *   3. Built static output contains all routes, OG PNGs, search index, TDM, zero pagefind/posts/__forms/thank-you
 *   4. Built Worker bundle has zero dev strings, zero @netlify, zero Turnstile/form API routes,
 *      zero build-time-only deps (css-what, domutils, satori, @resvg/resvg-js), and gzipped size < 3 MiB
 *   5. Portable WordPress bundles & 9-file canonical documentation check
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.cwd();
const THREE_MIB = 3 * 1024 * 1024;
let failures = 0;

function assertCheck(condition, label, fixHint = '') {
  if (condition) {
    console.log(`  [PASS] ${label}`);
  } else {
    failures++;
    console.error(`  [FAIL] ${label}${fixHint ? ` -> ${fixHint}` : ''}`);
  }
}

function stripJsoncComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
}

console.log('==> [1/5] Auditing wrangler.jsonc (ASSETS-only), Headers, Redirects & Netlify Stub...');

const wranglerPath = path.join(root, 'wrangler.jsonc');
assertCheck(existsSync(wranglerPath), 'wrangler.jsonc exists at repository root');

let wranglerConfig = null;
if (existsSync(wranglerPath)) {
  const rawWrangler = readFileSync(wranglerPath, 'utf8');
  assertCheck(!/"account_id"\s*:/.test(rawWrangler), 'wrangler.jsonc omits account_id');
  assertCheck(!/"zone_id"\s*:/.test(rawWrangler), 'wrangler.jsonc omits zone_id');
  assertCheck(!/"send_email"\s*:/.test(rawWrangler), 'wrangler.jsonc omits send_email (no EMAIL binding)');
  assertCheck(!/"kv_namespaces"\s*:/.test(rawWrangler), 'wrangler.jsonc omits kv_namespaces (no SESSION KV)');
  assertCheck(!/"images"\s*:/.test(rawWrangler), 'wrangler.jsonc omits images binding');
  assertCheck(!/"vars"\s*:/.test(rawWrangler), 'wrangler.jsonc omits unused form/mail vars');

  try {
    wranglerConfig = JSON.parse(stripJsoncComments(rawWrangler));
    assertCheck(wranglerConfig?.assets?.binding === 'ASSETS', 'wrangler.jsonc binds ASSETS');
    assertCheck(wranglerConfig?.assets?.run_worker_first === false, 'wrangler.jsonc sets assets.run_worker_first = false');
    assertCheck(
      Array.isArray(wranglerConfig?.compatibility_flags) && wranglerConfig.compatibility_flags.includes('nodejs_compat'),
      'wrangler.jsonc enables nodejs_compat compatibility flag',
    );
    const extraBindings = Object.keys(wranglerConfig).filter((k) =>
      ['send_email', 'kv_namespaces', 'd1_databases', 'r2_buckets', 'queues', 'durable_objects', 'images', 'ai', 'vectorize'].includes(k),
    );
    assertCheck(extraBindings.length === 0, 'wrangler.jsonc is strictly ASSETS-only (zero extra bindings)', extraBindings.join(', '));
  } catch (err) {
    assertCheck(false, 'wrangler.jsonc parses cleanly as JSONC', err instanceof Error ? err.message : String(err));
  }
}

const headersPath = path.join(root, 'public', '_headers');
assertCheck(existsSync(headersPath), 'public/_headers exists');
if (existsSync(headersPath)) {
  const h = readFileSync(headersPath, 'utf8');
  assertCheck(h.includes('TDM-Reservation: 1') && h.includes('TDM-Policy: https://olon502.com/terms'), 'public/_headers sets TDM-Reservation and TDM-Policy (olon502.com)');
  assertCheck(h.includes('Strict-Transport-Security') && h.includes('Content-Security-Policy-Report-Only'), 'public/_headers sets HSTS and CSP-Report-Only');
  assertCheck(!h.includes('challenges.cloudflare.com'), 'public/_headers drops challenges.cloudflare.com from CSP');
  assertCheck(h.includes("form-action 'none'"), "public/_headers enforces form-action 'none'");
}

const redirectsPath = path.join(root, 'public', '_redirects');
assertCheck(existsSync(redirectsPath), 'public/_redirects exists');
if (existsSync(redirectsPath)) {
  const r = readFileSync(redirectsPath, 'utf8');
  assertCheck(r.includes('/posts /publications 301') && r.includes('/posts/* /publications/:splat 301'), 'public/_redirects redirects /posts -> /publications (301)');
  assertCheck(r.includes('/contact /about#contact 301'), 'public/_redirects redirects /contact -> /about#contact (301)');
}

const assetsIgnorePath = path.join(root, 'public', '.assetsignore');
assertCheck(existsSync(assetsIgnorePath), 'public/.assetsignore exists');
if (existsSync(assetsIgnorePath)) {
  const ai = readFileSync(assetsIgnorePath, 'utf8');
  assertCheck(ai.includes('_worker.js') && ai.includes('*.map'), 'public/.assetsignore excludes _worker.js and sourcemaps');
}

const tomlPath = path.join(root, 'netlify.toml');
if (existsSync(tomlPath)) {
  const toml = readFileSync(tomlPath, 'utf8');
  assertCheck(
    toml.includes('wlon.netlify.app/*') &&
      toml.includes('https://olon502.com/:splat') &&
      toml.includes('publish = "public"') &&
      !toml.includes('npm run build') &&
      !toml.includes('[functions]'),
    'netlify.toml is a no-op wlon.netlify.app -> https://olon502.com 301 redirect stub',
  );
} else {
  assertCheck(false, 'netlify.toml exists as legacy 301 stub');
}

const gitignorePath = path.join(root, '.gitignore');
if (existsSync(gitignorePath)) {
  const gi = readFileSync(gitignorePath, 'utf8');
  assertCheck(gi.includes('.env') && gi.includes('dist/') && gi.includes('.wrangler/'), '.gitignore excludes .env, dist/, and .wrangler/');
}

const astroConfigPath = path.join(root, 'astro.config.mjs');
if (existsSync(astroConfigPath)) {
  const ac = readFileSync(astroConfigPath, 'utf8');
  assertCheck(ac.includes('@astrojs/cloudflare') && !ac.includes('@astrojs/netlify'), 'astro.config.mjs uses @astrojs/cloudflare (zero @astrojs/netlify)');
  assertCheck(ac.includes("driver: 'lru-cache'"), "astro.config.mjs uses session driver 'lru-cache' (zero SESSION KV)");
  assertCheck(ac.includes("imageService: 'passthrough'"), "astro.config.mjs uses imageService: 'passthrough' (zero Images binding)");
}

console.log('\n==> [2/5] Auditing Built Static Output & Unified Search Index...');

const staticDir = existsSync(path.join(root, 'dist', 'client'))
  ? path.join(root, 'dist', 'client')
  : path.join(root, 'dist');

function resolveBuiltRouteFile(routePath) {
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  const candidates =
    clean === ''
      ? [path.join(staticDir, 'index.html')]
      : [path.join(staticDir, `${clean}.html`), path.join(staticDir, clean, 'index.html')];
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

const requiredStaticFiles = [
  'rss.xml',
  'robots.txt',
  'sitemap-index.xml',
  'api/search-index.json',
  '.well-known/tdmrep.json',
  'og/default.png',
  'og/index.png',
  'og/en.png',
  'og/press.png',
  'og/en/press.png',
  'og/poems/eterofotoi-ilioi.png',
  'og/poems/proi-on.png',
];

for (const rel of requiredStaticFiles) {
  const full = path.join(staticDir, rel);
  assertCheck(existsSync(full) && statSync(full).size > 0, `${path.relative(root, full).replace(/\\/g, '/')} generated and non-empty`);
}

assertCheck(!existsSync(path.join(staticDir, 'pagefind')), 'pagefind/ retired (zero Pagefind WASM artifacts)');
assertCheck(!existsSync(path.join(staticDir, 'posts')), 'posts/ omitted from static build output');
assertCheck(!existsSync(path.join(staticDir, '__forms.html')), '__forms.html removed (no Netlify Forms skeleton)');
assertCheck(!existsSync(path.join(staticDir, 'thank-you.html')), 'thank-you.html removed (no form confirmation page)');
assertCheck(!existsSync(path.join(root, '.netlify')), 'no stale .netlify/ runtime directory emitted');

const tdmRepPath = path.join(staticDir, '.well-known', 'tdmrep.json');
if (existsSync(tdmRepPath)) {
  try {
    const parsedTdm = JSON.parse(readFileSync(tdmRepPath, 'utf8'));
    assertCheck(
      Array.isArray(parsedTdm) &&
        parsedTdm.length > 0 &&
        parsedTdm[0]['tdm-reservation'] === 1 &&
        parsedTdm[0]['tdm-policy'] === 'https://olon502.com/terms',
      'tdmrep.json is bare JSON array with integer tdm-reservation=1 and olon502.com policy',
    );
  } catch (err) {
    assertCheck(false, 'tdmrep.json valid JSON', err instanceof Error ? err.message : String(err));
  }
}

console.log('\n==> [3/5] Auditing Built Cloudflare Worker Bundle & 3 MiB Limit...');

const workerCandidates = [
  wranglerConfig?.main ? path.join(root, wranglerConfig.main) : null,
  path.join(root, 'dist', 'server', 'entry.mjs'),
  path.join(root, 'dist', '_worker.js', 'index.js'),
].filter(Boolean);

const workerEntry = workerCandidates.find((p) => existsSync(p) && statSync(p).isFile());
assertCheck(Boolean(workerEntry), `Worker entry bundle exists (${workerEntry ? path.relative(root, workerEntry).replace(/\\/g, '/') : 'missing'})`);

if (workerEntry) {
  const workerDir = path.dirname(workerEntry);
  const allWorkerJs = [];
  function walkJs(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkJs(full);
      else if (/\.(m?js)$/.test(entry.name)) allWorkerJs.push(full);
    }
  }
  walkJs(workerDir);

  let totalRaw = 0;
  let totalGzip = 0;
  const combinedTextParts = [];
  for (const file of allWorkerJs) {
    const buf = readFileSync(file);
    totalRaw += buf.length;
    totalGzip += gzipSync(buf).length;
    combinedTextParts.push(buf.toString('utf8'));
  }
  const combined = combinedTextParts.join('\n');

  console.log(`  [INFO] Worker JS files: ${allWorkerJs.length}, raw: ${(totalRaw / 1024).toFixed(1)} KB (${totalRaw} B), gzip: ${(totalGzip / 1024).toFixed(1)} KB (${totalGzip} B)`);
  assertCheck(totalGzip < THREE_MIB, `Worker gzipped size (${(totalGzip / 1024).toFixed(1)} KB) < 3 MiB Workers Free limit`);
  assertCheck(!combined.includes('/@vite/client'), 'Worker bundle contains zero Vite dev strings (/@vite/client)');
  assertCheck(!combined.includes('@netlify/'), 'Worker bundle contains zero @netlify/ imports');
  assertCheck(!combined.includes('challenges.cloudflare.com'), 'Worker bundle contains zero Turnstile references');

  const retiredApiModules = ['pages/api/contact.astro.mjs', 'pages/api/newsletter.astro.mjs', 'pages/api/csrf.astro.mjs'];
  for (const mod of retiredApiModules) {
    assertCheck(
      !allWorkerJs.some((f) => path.relative(workerDir, f).replace(/\\/g, '/') === mod),
      `Worker bundle omits retired API route "${mod}"`,
    );
  }

  const kvChunkExists = allWorkerJs.some((f) => path.basename(f).startsWith('cloudflare-kv-binding'));
  const manifestFiles = allWorkerJs.filter((f) => path.basename(f).startsWith('manifest_'));
  const manifestUsesLru = manifestFiles.every((f) => {
    const txt = readFileSync(f, 'utf8');
    if (!txt.includes('sessionConfig.driverModule')) return true;
    return txt.includes('lru-cache') && !txt.includes("driverModule = () => import('./chunks/cloudflare-kv-binding");
  });
  assertCheck(!kvChunkExists && manifestUsesLru, 'Worker bundle uses lru-cache session driver (no cloudflare-kv-binding chunk / SESSION KV)');

  const forbiddenDeps = ['css-what', 'domutils', 'satori', '@resvg/resvg-js', 'resvg_bg.wasm'];
  for (const dep of forbiddenDeps) {
    assertCheck(!combined.includes(dep), `Worker bundle contains zero runtime reference to "${dep}"`);
  }
}

console.log('\n==> [4/5] Auditing Portable Headless WordPress Bundles...');
assertCheck(existsSync(path.join(root, 'wordpress', 'plugins', 'cms-502-core', 'cms-502-core.php')), 'wordpress/plugins/cms-502-core source ready');
assertCheck(existsSync(path.join(root, 'wordpress', 'themes', 'cms-502-headless', 'style.css')), 'wordpress/themes/cms-502-headless source ready');

console.log('\n==> [5/5] Auditing Documentation Canon (README + AGENTS.md + 9 docs files)...');
const canonDocs = ['ATOMIC_CATALOG.md','BACKEND_ARCHITECTURE.md','CONTACT_FORM_SETUP.md','DESIGN_SYSTEM.md','FEATURE_MAP.md','FRONTEND_ARCHITECTURE.md','PROJECT_ROADMAP.md','QA_TESTING.md','SECURITY_GDPR.md'];
const docsPath = path.join(root, 'docs');
const docsNow = existsSync(docsPath) ? readdirSync(docsPath).filter((n) => n.toLowerCase().endsWith('.md')).sort() : [];
assertCheck(
  JSON.stringify(docsNow) === JSON.stringify([...canonDocs].sort()),
  'Documentation canon: docs/ holds exactly the 9 canonical files',
  docsNow.join(', '),
);

if (failures > 0) {
  console.error(`\nCLOUDFLARE PRE-FLIGHT FAILED (${failures} issue(s) found).`);
  process.exit(1);
}

console.log('\nCLOUDFLARE PRE-FLIGHT PASSED: Project is ready for Cloudflare Workers + Static Assets (ASSETS-only)!');
