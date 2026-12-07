import type { APIRoute } from 'astro';
import { getUnifiedEntries } from '../../lib/wp/client';

export const GET: APIRoute = async () => {
  const entries = await getUnifiedEntries({ limit: 100 });
  const compact = entries.map((e) => ({
    title: e.title,
    uri: e.uri,
    entityType: e.entityType,
    summary: e.summary,
    epigraph: e.epigraph,
    categories: e.categories.map((c) => c.name),
  }));

  return new Response(JSON.stringify(compact), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
