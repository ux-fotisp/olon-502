import type { APIRoute } from 'astro';
import { buildUnifiedSearchCatalog } from '../../data/catalog';

export const GET: APIRoute = async () => {
  const catalog = buildUnifiedSearchCatalog();

  return new Response(JSON.stringify(catalog), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
