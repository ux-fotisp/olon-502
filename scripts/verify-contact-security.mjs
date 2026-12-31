import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = existsSync(path.join(root, 'dist', 'client'))
  ? path.join(root, 'dist', 'client')
  : path.join(root, 'dist');

function walkFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

function readRouteHtml(relCandidates) {
  for (const rel of relCandidates) {
    const full = path.join(distDir, rel);
    if (existsSync(full)) return readFileSync(full, 'utf8');
  }
  throw new Error(`Missing built HTML for candidates: ${relCandidates.join(', ')}`);
}

console.log('==> [Contact Invariants] Verifying form-free direct contact architecture...\n');

// 1. Retired form/mail API routes must NOT exist in src/ or dist/
const absentPaths = [
  'src/pages/api/contact.ts',
  'src/pages/api/newsletter.ts',
  'src/pages/api/csrf.ts',
  'src/lib/server/mail.ts',
  'src/lib/server/contact-handler.ts',
  'src/lib/server/security.ts',
  'src/components/ContactDispatchForm.astro',
  'src/components/NewsletterDispatchForm.astro',
  'src/pages/thank-you.astro',
  'dist/api/contact',
  'dist/api/newsletter',
  'dist/api/csrf',
  'dist/_worker.js/pages/api/contact.astro.mjs',
  'dist/_worker.js/pages/api/newsletter.astro.mjs',
  'dist/_worker.js/pages/api/csrf.astro.mjs',
  'dist/thank-you.html',
  'dist/__forms.html',
];
for (const rel of absentPaths) {
  assert.equal(existsSync(path.join(root, rel)), false, `Expected absent: ${rel}`);
}
console.log('  [PASS] (1) All retired form, mail, CSRF, and thank-you artifacts are absent');

// 2. Zero Turnstile / send_email / form-endpoint artifacts in src/, public/, wrangler.jsonc
const bannedPatterns = [
  /challenges\.cloudflare\.com/i,
  /\bturnstile\b/i,
  /ContactDispatchForm/,
  /NewsletterDispatchForm/,
  /\/api\/contact\b/,
  /\/api\/newsletter\b/,
  /\/api\/csrf\b/,
  /\bsend_email\b/,
];
const sourceFiles = [
  ...walkFiles(path.join(root, 'src')),
  ...walkFiles(path.join(root, 'public')),
  path.join(root, 'wrangler.jsonc'),
];
for (const file of sourceFiles) {
  if (!existsSync(file) || /\.(png|woff2?|svg|jpg|jpeg|webp)$/i.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  for (const pat of bannedPatterns) {
    assert.equal(pat.test(text), false, `Forbidden pattern ${pat} found in ${path.relative(root, file)}`);
  }
}
console.log('  [PASS] (2) Zero Turnstile, send_email, or form-endpoint references in src/, public/, wrangler.jsonc');

// 3. CSP in public/_headers & src/middleware.ts blocks form submissions & drops Turnstile
const headersText = readFileSync(path.join(root, 'public', '_headers'), 'utf8');
const middlewareText = readFileSync(path.join(root, 'src', 'middleware.ts'), 'utf8');
for (const [label, text] of [['public/_headers', headersText], ['src/middleware.ts', middlewareText]]) {
  assert.equal(text.includes('challenges.cloudflare.com'), false, `${label} must omit challenges.cloudflare.com`);
  assert.equal(text.includes("form-action 'none'"), true, `${label} must set form-action 'none'`);
}
console.log("  [PASS] (3) CSP omits challenges.cloudflare.com and sets form-action 'none'");

// 4. Direct mailto:fotispastrakis@gmail.com + progressive-enhancement copy button render in EL & EN
const directRoutes = [
  ['/', ['index.html']],
  ['/about', ['about.html', 'about/index.html']],
  ['/contact', ['contact.html', 'contact/index.html']],
  ['/en', ['en.html', 'en/index.html']],
  ['/en/about', ['en/about.html', 'en/about/index.html']],
];
for (const [label, candidates] of directRoutes) {
  const html = readRouteHtml(candidates);
  assert.equal(html.includes('href="mailto:fotispastrakis@gmail.com"'), true, `${label} missing mailto: link`);
  assert.equal(html.includes('data-copy-email="fotispastrakis@gmail.com"'), true, `${label} missing copy button`);
  assert.equal(html.includes('aria-live="polite"'), true, `${label} missing aria-live="polite" copy status`);
  assert.equal(html.includes('ContactDispatchForm'), false, `${label} leaked ContactDispatchForm`);
  assert.equal(html.includes('NewsletterDispatchForm'), false, `${label} leaked NewsletterDispatchForm`);
}
for (const [label, candidates] of [['/press', ['press.html', 'press/index.html']], ['/en/press', ['en/press.html', 'en/press/index.html']]]) {
  const html = readRouteHtml(candidates);
  assert.equal(html.includes('href="mailto:fotispastrakis@gmail.com"'), true, `${label} missing press mailto: link`);
}
console.log('  [PASS] (4) Direct mailto:fotispastrakis@gmail.com + accessible copy button verified across EL & EN routes');

// 5. Built dist/ HTML contains zero Turnstile scripts or /api/{contact,newsletter,csrf} links
const builtHtml = walkFiles(distDir).filter((f) => f.endsWith('.html'));
for (const file of builtHtml) {
  const html = readFileSync(file, 'utf8');
  assert.equal(html.includes('challenges.cloudflare.com'), false, `Built HTML leaked Turnstile: ${path.relative(root, file)}`);
  assert.equal(/\/api\/(contact|newsletter|csrf)\b/.test(html), false, `Built HTML leaked retired API route: ${path.relative(root, file)}`);
}
console.log(`  [PASS] (5) Zero Turnstile or retired API route leaks across ${builtHtml.length} built HTML pages`);

console.log('\nALL FORM-FREE DIRECT CONTACT INVARIANTS PASSED!');
