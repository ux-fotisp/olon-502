// @ts-check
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

export default defineConfig({
  site: resolvedSite,
  output: 'static',
  adapter: netlify(),
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/preview') && !page.includes('/thank-you'),
    }),
  ],
  trailingSlash: 'never',
  build: {
    format: 'directory',
  },
});
