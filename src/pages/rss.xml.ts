import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getSiteOverview, getUnifiedEntries } from '../lib/wp/client';

export const GET: APIRoute = async (context) => {
  const [site, entries] = await Promise.all([
    getSiteOverview(),
    getUnifiedEntries({ limit: 100 }),
  ]);

  return rss({
    title: `${site.siteTitle} — ${site.siteTagline}`,
    description: 'Prose posts and poems from 502.',
    site: context.site ?? 'http://localhost:4321',
    items: entries.map((entry) => ({
      title: entry.entityType === 'poem' ? `${entry.title} (Poem)` : entry.title,
      pubDate: new Date(entry.date),
      description: entry.epigraph ?? entry.summary ?? '',
      link: entry.uri,
      categories: entry.categories.map((c) => c.name),
    })),
  });
};
