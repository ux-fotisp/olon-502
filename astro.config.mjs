// @ts-check
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.URL || process.env.PUBLIC_SITE_URL || 'http://localhost:4321',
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
