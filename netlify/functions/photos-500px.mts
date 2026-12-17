import type { Context } from '@netlify/functions';
import { fetchSipnoFrom500pxGraphQL } from '../../src/lib/fivehundredpx.ts';

/**
 * Live 500px GraphQL proxy for https://500px.com/p/sipno so signed CDN URLs refresh automatically.
 */
export default async function handler(req: Request, _context?: Context): Promise<Response> {
  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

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
}
