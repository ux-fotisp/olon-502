#!/usr/bin/env node
/**
 * Local Production Static Preview & HTTP Smoke Verifier (`dist/`)
 *
 * Replaces `astro preview` (which @astrojs/netlify does not implement) so
 * you can preview the exact built `dist/` folder—including `/api/search-index.json`,
 * RSS, Sitemap, robots.txt, and Netlify-style Pretty URLs—100% offline.
 *
 * Usage:
 *   node scripts/preview-dist.mjs              # Serves dist/ on http://localhost:4321
 *   node scripts/preview-dist.mjs --port 5000  # Custom port
 *   node scripts/preview-dist.mjs --smoke-test # Starts server, probes all core routes, exits
 */

import { existsSync, statSync, createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');

if (!existsSync(distDir)) {
  console.error('[502 preview] Missing dist/ directory. Run `npm run build` first.');
  process.exit(1);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wasm': 'application/wasm',
};

function resolveStaticFile(urlPathname) {
  const decoded = decodeURIComponent(urlPathname.split('?')[0] || '/');
  const normalized = path.posix.normalize(decoded);
  const candidate = path.resolve(distDir, `.${normalized}`);

  // Prevent directory traversal outside dist/
  if (!candidate.startsWith(distDir)) {
    return null;
  }

  if (existsSync(candidate)) {
    const stat = statSync(candidate);
    if (stat.isFile()) {
      return candidate;
    }
    if (stat.isDirectory()) {
      const indexHtml = path.join(candidate, 'index.html');
      if (existsSync(indexHtml)) {
        return indexHtml;
      }
    }
  }

  // Netlify Pretty URL fallback (`/about` -> `dist/about/index.html` or `dist/about.html`)
  const dirIndex = path.join(candidate, 'index.html');
  if (existsSync(dirIndex)) {
    return dirIndex;
  }
  const htmlExt = `${candidate}.html`;
  if (existsSync(htmlExt)) {
    return htmlExt;
  }

  return null;
}

const server = http.createServer(async (req, res) => {
  const reqUrl = req.url || '/';
  const cleanUrl = reqUrl.split('?')[0];

  // Local preview emulation for GET /api/csrf
  if (cleanUrl === '/api/csrf' && req.method === 'GET') {
    const token = `preview-local-csrf.${Date.now()}`;
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Set-Cookie': `olon_csrf=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600`,
    });
    res.end(JSON.stringify({ csrfToken: token, issuedAt: Date.now() }));
    return;
  }

  // Local preview emulation for POST /api/contact (fail-closed without live Workers EMAIL binding)
  if (cleanUrl === '/api/contact' && req.method === 'POST') {
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        ok: false,
        code: 'MAIL_UNAVAILABLE',
        message: {
          en: 'Direct mail delivery requires the Cloudflare Workers EMAIL binding.',
          el: 'Η άμεση αποστολή email απαιτεί το Cloudflare Workers EMAIL binding.',
        },
      }),
    );
    return;
  }

  // Local preview emulation for POST /api/newsletter (fail-closed transactional-only policy)
  if (cleanUrl === '/api/newsletter' && req.method === 'POST') {
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        ok: false,
        code: 'NEWSLETTER_DISABLED',
        message: {
          en: 'Email list subscriptions are disabled on the zero-cost transactional mail setup.',
          el: 'Οι εγγραφές λίστας email είναι απενεργοποιημένες στο δωρεάν σχήμα συναλλακτικού ταχυδρομείου.',
        },
      }),
    );
    return;
  }

  // Local preview emulation for GET /api/photos-500px
  if (cleanUrl === '/api/photos-500px' && req.method === 'GET') {
    try {
      const { fetchSipnoFrom500pxGraphQL } = await import('../src/lib/fivehundredpx.ts');
      const liveArchive = await fetchSipnoFrom500pxGraphQL('sipno');
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(JSON.stringify(liveArchive));
    } catch {
      try {
        const snapPath = path.resolve(process.cwd(), 'src/data/sipno-500px-snapshot.json');
        const snapJson = await readFile(snapPath, 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(snapJson);
      } catch {
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: '500px unavailable' }));
      }
    }
    return;
  }

  // Local preview emulation for permanent 301 redirects (/posts -> /publications)
  const normalizedClean = cleanUrl.replace(/\/+$/, '') || '/';
  if (normalizedClean === '/posts') {
    res.writeHead(301, { Location: '/publications' });
    res.end();
    return;
  }
  if (normalizedClean === '/posts/gama-to-amvourgo-kai-erotepsou') {
    res.writeHead(301, { Location: '/publications/gama-to-amvourgo-kai-erotefsou' });
    res.end();
    return;
  }
  if (normalizedClean.startsWith('/posts/')) {
    const slug = normalizedClean.slice('/posts/'.length);
    if (slug && !slug.includes('/')) {
      res.writeHead(301, { Location: `/publications/${slug}` });
      res.end();
      return;
    }
  }

  const resolved = resolveStaticFile(reqUrl);

  if (resolved) {
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
      'TDM-Reservation': '1',
      'TDM-Policy': 'https://olon502.com/terms',
      'Content-Security-Policy-Report-Only':
        "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.500px.cloud https://*.500px.org https://500px.com; font-src 'self' data:; connect-src 'self' https://challenges.cloudflare.com https://api-neo.500px.com; media-src 'self' data: blob:; frame-src https://challenges.cloudflare.com https://w.soundcloud.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
    });
    createReadStream(resolved).pipe(res);
    return;
  }

  // Netlify 404.html fallback
  const notFoundPage = path.join(distDir, '404.html');
  if (existsSync(notFoundPage)) {
    const html = await readFile(notFoundPage);
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 Not Found');
});

const args = process.argv.slice(2);
const isSmokeTest = args.includes('--smoke-test');
const portFlagIndex = args.indexOf('--port');
const requestedPort =
  portFlagIndex !== -1 && args[portFlagIndex + 1]
    ? Number(args[portFlagIndex + 1])
    : Number(process.env.PORT || 4321);

if (isSmokeTest) {
  server.listen(0, '127.0.0.1', async () => {
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 4321;
    const base = `http://127.0.0.1:${port}`;

    const checks = [
      { path: '/', expectStatus: 200, expectMatch: '502' },
      { path: '/posts', expectStatus: 301, expectLocation: '/publications', expectMatch: '' },
      { path: '/posts/fota-kamera-pame', expectStatus: 301, expectLocation: '/publications/fota-kamera-pame', expectMatch: '' },
      { path: '/poems', expectStatus: 200, expectMatch: 'Ποιήματα' },
      { path: '/poems/eterofotoi-ilioi', expectStatus: 200, expectMatch: 'Ετερόφωτοι ήλιοι' },
      { path: '/poems/kirozini', expectStatus: 200, expectMatch: 'Kerosene' },
      { path: '/poems/skylopnichtes', expectStatus: 200, expectMatch: 'Dog-Drowners' },
      { path: '/poems/proi-on', expectStatus: 200, expectMatch: 'Προϊ-ον' },
      { path: '/publications', expectStatus: 200, expectMatch: 'Δημοσιεύσεις' },
      { path: '/publications/fota-kamera-pame', expectStatus: 200, expectMatch: 'Φώτα, κάμερα, πάμε!' },
      { path: '/publications/gama-to-amvourgo-kai-erotefsou', expectStatus: 200, expectMatch: 'Αμβούργο' },
      { path: '/other-arts', expectStatus: 200, expectMatch: 'Άλλες Τέχνες' },
      { path: '/other-arts/photography', expectStatus: 200, expectMatch: '500px.com/p/sipno' },
      { path: '/other-arts/photography/under-urban-sky-h0qo8', expectStatus: 200, expectMatch: 'Canon EOS 600D' },
      { path: '/other-arts/music/nocturne-for-wet-limestone', expectStatus: 200, expectMatch: 'Nocturne for Wet Limestone' },
      { path: '/other-arts/photography/athens-sodium-rain', expectStatus: 200, expectMatch: 'Athens Sodium Rain' },
      { path: '/contact', expectStatus: 200, expectMatch: 'Επικοινωνήστε' },
      { path: '/search', expectStatus: 200, expectMatch: 'Αναζητήστε' },
      { path: '/api/search-index.json', expectStatus: 200, expectMatch: 'POEM' },
      { path: '/categories', expectStatus: 200, expectMatch: 'Categories' },
      { path: '/categories/y2017', expectStatus: 200, expectMatch: '2017' },
      { path: '/about', expectStatus: 200, expectMatch: 'Σχετικά με εμένα' },
      { path: '/about/olon', expectStatus: 200, expectMatch: 'The Room Ώλον (olon)' },
      { path: '/about/origin-philosophy', expectStatus: 200, expectMatch: 'Origin / Philosophy' },
      { path: '/press', expectStatus: 200, expectMatch: 'Φάκελος Τύπου' },
      { path: '/en/press', expectStatus: 200, expectMatch: 'Master Existence Statement' },
      { path: '/privacy', expectStatus: 200, expectMatch: 'Πολιτική Απορρήτου' },
      { path: '/cookies', expectStatus: 200, expectMatch: 'Πολιτική Cookies' },
      { path: '/terms', expectStatus: 200, expectMatch: '21B' },
      { path: '/.well-known/tdmrep.json', expectStatus: 200, expectMatch: '"tdm-reservation": 1' },
      { path: '/og/poems/eterofotoi-ilioi.png', expectStatus: 200, expectMatch: '' },
      { path: '/og/press.png', expectStatus: 200, expectMatch: '' },
      { path: '/rss.xml', expectStatus: 200, expectMatch: '<rss' },
      { path: '/robots.txt', expectStatus: 200, expectMatch: 'User-agent:' },
      { path: '/sitemap-index.xml', expectStatus: 200, expectMatch: 'sitemapindex' },
      { path: '/non-existent-route-502', expectStatus: 404, expectMatch: '404' },
    ];

    console.log(`==> [502 Local Smoke Test] Probing built site at ${base}...`);
    let failures = 0;

    for (const check of checks) {
      try {
        const res = await fetch(`${base}${check.path}`, { redirect: 'manual' });
        const text = await res.text();
        const statusOk = res.status === check.expectStatus;
        const locationOk = !check.expectLocation || res.headers.get('location') === check.expectLocation;
        const bodyOk = !check.expectMatch || text.includes(check.expectMatch);

        if (statusOk && locationOk && bodyOk) {
          console.log(
            `  [PASS] HTTP ${res.status} ${check.path}${check.expectLocation ? ` -> ${check.expectLocation}` : ''}`,
          );
        } else {
          failures++;
          console.error(
            `  [FAIL] ${check.path} — expected HTTP ${check.expectStatus}${check.expectLocation ? ` -> ${check.expectLocation}` : ''} containing "${check.expectMatch}", got HTTP ${res.status}${res.headers.get('location') ? ` -> ${res.headers.get('location')}` : ''}`,
          );
        }
      } catch (err) {
        failures++;
        console.error(`  [FAIL] ${check.path} — ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    server.closeAllConnections?.();
    server.close(() => {
      if (failures > 0) {
        console.error(`\nSmoke test failed (${failures} check(s) failed).`);
        process.exitCode = 1;
        return;
      }
      console.log(`\nALL ${checks.length} LOCAL PRODUCTION ROUTES VERIFIED!`);
      process.exitCode = 0;
    });
  });
} else {
  server.listen(requestedPort, () => {
    console.log(`\n  502 Local Production Preview running at:`);
    console.log(`  -> http://localhost:${requestedPort}\n`);
    console.log(`  (Serving static dist/ + unified search index. Press Ctrl+C to stop.)`);
  });
}
