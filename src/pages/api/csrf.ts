import type { APIRoute } from 'astro';
import { createCsrfHandler } from '../../lib/server/contact-handler.ts';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals }) => {
  const runtimeEnv = (locals?.runtime?.env ?? {}) as Record<string, unknown>;
  const getEnv = (key: string): string | undefined => {
    const val = runtimeEnv[key];
    return typeof val === 'string' ? val : process.env[key];
  };
  return createCsrfHandler({ getEnv })(request);
};
