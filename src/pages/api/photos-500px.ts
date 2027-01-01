import type { APIRoute } from 'astro';
import { fetchSipnoFrom500pxGraphQL } from '../../lib/fivehundredpx.ts';

export const prerender = false;

/**
 * Live 500px GraphQL proxy for https://500px.com/p/sipno so signed CDN URLs refresh automatically.
 */
export const GET: APIRoute = async () => {
  try {
    const archive = await fetchSipnoFrom500pxGraphQL('sipno');
    return new Response(JSON.stringify(archive), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Upstream 500px unavailable' }), {
      status: 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
};
