import type { Context } from '@netlify/functions';
import {
  LOCKED_RECIPIENT_EMAIL,
  buildFormattedEmailPayload,
  dispatchTransactionalEmail,
} from './_shared/mail.mts';

function getEnv(key: string): string | undefined {
  const netlifyEnv = (globalThis as { Netlify?: { env?: { get?: (k: string) => string | undefined } } }).Netlify?.env;
  return netlifyEnv?.get?.(key) ?? process.env[key];
}

/**
 * Netlify automatic background hook triggered whenever a native Netlify Form
 * (such as Home page `quiet-dispatch`) receives a submission, forwarding it
 * straight to fotispastrakis@gmail.com.
 */
export default async function handler(req: Request, _context?: Context): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const body = (await req.json()) as {
      payload?: {
        form_name?: string;
        data?: Record<string, unknown>;
        name?: string;
        email?: string;
      };
    };

    const formData = body?.payload?.data ?? {};
    const formName = String(body?.payload?.form_name || 'quiet-dispatch');
    const name = String(formData.name || body?.payload?.name || 'Visitor').trim();
    const email = String(formData.email || body?.payload?.email || '').trim();
    const note = String(formData.note || formData.message || '').trim();

    if (!email || !note) {
      return new Response(JSON.stringify({ ok: true, skipped: 'empty' }), { status: 200 });
    }

    const recipient = getEnv('CONTACT_RECIPIENT_EMAIL') || LOCKED_RECIPIENT_EMAIL;
    const mailApiKey = getEnv('MAIL_API_KEY') ?? '';
    const mailProvider = getEnv('MAIL_PROVIDER');
    const mailSenderEmail = getEnv('MAIL_SENDER_EMAIL');

    const payload = buildFormattedEmailPayload({
      recipient,
      senderEmail: mailSenderEmail,
      name,
      email,
      subject: formName === 'quiet-dispatch' ? 'Quiet Dispatch' : String(formData.subject || 'General'),
      message: note,
    });

    await dispatchTransactionalEmail(payload, {
      mailApiKey,
      mailProvider,
      mailSenderEmail,
    });

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    console.error('[submission-created] failed to forward form submission:', err);
    return new Response(JSON.stringify({ ok: false }), { status: 500 });
  }
}
