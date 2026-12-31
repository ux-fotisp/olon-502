import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const siteHost = (() => {
    try {
      return site ? new URL(site.toString()).hostname.toLowerCase() : '';
    } catch {
      return '';
    }
  })();
  const isNonProdSite =
    (process.env.CF_NON_PROD === 'true') ||
    (Boolean(siteHost) &&
      siteHost !== 'olon502.com' &&
      siteHost !== 'www.olon502.com' &&
      siteHost !== 'localhost' &&
      siteHost !== '127.0.0.1');

  if (isNonProdSite) {
    return new Response(
      ['# Block indexing on preview and non-production deployments', 'User-agent: *', 'Disallow: /', ''].join('\n'),
      {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }

  const baseUrl = (site?.toString() || 'https://olon502.com').replace(/\/$/, '');
  const body = [
    '# AI model-training crawlers — disallowed (EU DSM Art. 4(3), GR Law 4996/2022 Art. 9 / Law 2121/1993 Art. 21B, EU AI Act Art. 53(1)(c))',
    'User-agent: GPTBot',
    'Disallow: /',
    '',
    'User-agent: ClaudeBot',
    'Disallow: /',
    '',
    'User-agent: Google-Extended',
    'Disallow: /',
    '',
    'User-agent: Applebot-Extended',
    'Disallow: /',
    '',
    'User-agent: CCBot',
    'Disallow: /',
    '',
    'User-agent: meta-externalagent',
    'Disallow: /',
    '',
    '# AI search / citation crawlers — allowed',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: Claude-SearchBot',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    '# Default policy + additive lowercase IETF AIPREF preference',
    'User-agent: *',
    'Content-Usage: train-ai=n, search=y',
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
