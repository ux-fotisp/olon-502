// @ts-check
import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import sitemap from '@astrojs/sitemap';

// Resolve canonical site URL accurately across Netlify Production, Deploy Previews, Branch Deploys, and Local Dev
const resolvedSite =
  process.env.CONTEXT === 'production'
    ? process.env.URL || process.env.PUBLIC_SITE_URL || 'http://localhost:4321'
    : process.env.DEPLOY_PRIME_URL ||
      process.env.URL ||
      process.env.PUBLIC_SITE_URL ||
      'http://localhost:4321';

// Load @Sipno 500px snapshot URIs so thin single-language photo detail pages stay out of the sitemap
const sipnoSnapshot = JSON.parse(
  fs.readFileSync(new URL('./src/data/sipno-500px-snapshot.json', import.meta.url), 'utf8'),
);
const sipnoPhotoUris = new Set(
  (sipnoSnapshot.photos ?? []).map(/** @param {{ uri?: string }} p */ (p) => String(p.uri || '').replace(/\/+$/, '')),
);
const legacyPhotoSlugs = new Set([
  'athens-sodium-rain',
  'piraeus-chalk-headland',
  'borrowed-desk-still-life',
  'stairwell-room-502',
]);

async function detectLiveWordPress() {
  if ((process.env.WP_FORCE_SEED ?? '').trim().toLowerCase() === 'true') {
    return false;
  }
  const endpoint = (process.env.WP_GRAPHQL_URL ?? '').trim() || 'http://localhost:8080/graphql';
  const isLocal = endpoint.includes('localhost') || endpoint.includes('127.0.0.1');
  const timeoutMs = isLocal ? 2200 : 8000;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '{ __typename }' }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return false;
    const json = await res.json();
    return Boolean(json?.data?.__typename);
  } catch {
    return false;
  }
}

const isLiveWp = await detectLiveWordPress();

export default defineConfig({
  site: resolvedSite,
  output: 'static',
  adapter: netlify(),
  integrations: [
    sitemap({
      filter: (page) => {
        const rawPath = new URL(page).pathname.replace(/(\/index)?\.html$/i, '');
        const p = rawPath.replace(/\/+$/, '') || '/';
        if (
          p === '/preview' ||
          p.startsWith('/preview/') ||
          p === '/thank-you' ||
          p === '/404' ||
          p === '/contact' ||
          p === '/privacy' ||
          p === '/cookies' ||
          p === '/terms'
        ) {
          return false;
        }
        if (!isLiveWp && (p === '/posts' || p.startsWith('/posts/'))) {
          return false;
        }
        if (p.startsWith('/other-arts/photography/')) {
          const slug = p.slice('/other-arts/photography/'.length);
          if (sipnoPhotoUris.has(p) || !legacyPhotoSlugs.has(slug)) {
            return false;
          }
        }
        return true;
      },
    }),
  ],
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
  vite: {
    ssr: {
      external: ['@resvg/resvg-js'],
    },
  },
});
