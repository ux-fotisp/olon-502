import type { APIRoute } from 'astro';
import { createContactHandler } from '../../lib/server/contact-handler.ts';
import type { EmailBindingLike } from '../../lib/server/mail.ts';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const runtimeEnv = (locals?.runtime?.env ?? {}) as Record<string, unknown>;
  const getEnv = (key: string): string | undefined => {
    const val = runtimeEnv[key];
    return typeof val === 'string' ? val : process.env[key];
  };
  const getEmailBinding = (): EmailBindingLike | undefined => {
    const binding = runtimeEnv.EMAIL;
    if (binding && typeof (binding as EmailBindingLike).send === 'function') {
      return binding as EmailBindingLike;
    }
    return undefined;
  };
  return createContactHandler({ getEnv, getEmailBinding })(request);
};
