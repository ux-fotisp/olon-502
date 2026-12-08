import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const isNetlifyNonProd =
    process.env.NETLIFY === 'true' &&
    Boolean(process.env.CONTEXT) &&
    process.env.CONTEXT !== 'production';

  if (isNetlifyNonProd) {
    return new Response(
      ['# Block indexing on Netlify Deploy Previews & Branch Deploys', 'User-agent: *', 'Disallow: /', ''].join('\n'),
      {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }

  const baseUrl = (site?.toString() || 'http://localhost:4321').replace(/\/$/, '');
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /preview',
    'Disallow: /thank-you',
    '',
    `Sitemap: ${baseUrl}/sitemap-index.xml`,
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
