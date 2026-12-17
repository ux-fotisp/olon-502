import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/functions';
import { z } from 'zod';
import {
  CSRF_COOKIE_LOCAL,
  CSRF_COOKIE_PROD,
  PRODUCTION_ORIGIN,
  escapeHtml,
  extractCookieValue,
  isAllowedRequestOrigin,
  isLocalHttpRequest,
  jsonResponse,
  stripCrlf,
  verifyDoubleSubmitCsrf,
} from './_shared/security.mts';

export const ALLOWED_SUBJECTS = ['General', 'Exhibition', 'Licensing', 'Collaboration'] as const;
export type AllowedSubject = (typeof ALLOWED_SUBJECTS)[number];

const EMAIL_RFC_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const MAX_15M_REQUESTS = 3;
const MAX_24H_REQUESTS = 10;
const MIN_DWELL_MS = 3000;
const MAX_DWELL_MS = 24 * 60 * 60 * 1000;

export interface RateLimitStore {
  get: (key: string, opts?: { type?: 'json' }) => Promise<unknown>;
  setJSON: (key: string, value: unknown) => Promise<void>;
}

export interface EmailSendPayload {
  recipient: string;
  senderEmail: string;
  replyToEmail: string;
  replyToName: string;
  subjectLine: string;
  textContent: string;
  htmlContent: string;
  fields: {
    name: string;
    email: string;
    subject: AllowedSubject;
    message: string;
  };
}

export interface ContactHandlerDeps {
  getEnv?: (key: string) => string | undefined;
  now?: () => number;
  getRateLimitStore?: () => RateLimitStore;
  verifyTurnstile?: (args: {
    secret: string;
    token: string;
    remoteIp: string;
  }) => Promise<boolean>;
  sendEmail?: (payload: EmailSendPayload, env: { apiKey: string; provider: 'brevo' | 'resend' }) => Promise<void>;
}

const ContactPayloadSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().max(254).regex(EMAIL_RFC_REGEX),
  subject: z.enum(ALLOWED_SUBJECTS),
  message: z.string().trim().min(10).max(2500),
  turnstileToken: z.string().trim().max(2048).optional().default(''),
});

function defaultGetEnv(key: string): string | undefined {
  const netlifyEnv = (globalThis as { Netlify?: { env?: { get?: (k: string) => string | undefined } } }).Netlify?.env;
  return netlifyEnv?.get?.(key) ?? process.env[key];
}

function defaultGetRateLimitStore(): RateLimitStore {
  const store = getStore({ name: 'contact-rate-limits', consistency: 'strong' });
  return {
    get: (key) => store.get(key, { type: 'json' }),
    setJSON: async (key, value) => {
      await store.setJSON(key, value);
    },
  };
}

async function defaultVerifyTurnstile(args: {
  secret: string;
  token: string;
  remoteIp: string;
}): Promise<boolean> {
  const form = new URLSearchParams();
  form.set('secret', args.secret);
  form.set('response', args.token);
  if (args.remoteIp && args.remoteIp !== 'unknown') {
    form.set('remoteip', args.remoteIp);
  }

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return data?.success === true;
}

async function defaultSendEmail(
  payload: EmailSendPayload,
  env: { apiKey: string; provider: 'brevo' | 'resend' },
): Promise<void> {
  if (env.provider === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `ΩΛΟΝ 502 <${payload.senderEmail}>`,
        to: [payload.recipient],
        reply_to: payload.replyToEmail,
        subject: payload.subjectLine,
        text: payload.textContent,
        html: payload.htmlContent,
      }),
    });
    if (!res.ok) {
      throw new Error(`Resend API error: HTTP ${res.status}`);
    }
    return;
  }

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: { email: payload.senderEmail, name: 'ΩΛΟΝ 502 Contact' },
      to: [{ email: payload.recipient, name: 'Fotis Pastrakis' }],
      replyTo: { email: payload.replyToEmail, name: payload.replyToName },
      subject: payload.subjectLine,
      textContent: payload.textContent,
      htmlContent: payload.htmlContent,
    }),
  });
  if (!res.ok) {
    throw new Error(`Brevo API error: HTTP ${res.status}`);
  }
}

function getClientIp(req: Request, context?: Context): string {
  const nfIp = req.headers.get('x-nf-client-connection-ip')?.trim();
  if (nfIp) return nfIp;
  if (context?.ip) return context.ip;
  return 'unknown';
}

/**
 * Hardened serverless contact handler with origin verification, signed CSRF cookie,
 * honeypot + dwell time gate, Netlify Blobs sliding-window rate limit, zod schema +
 * CRLF/HTML sanitization, Cloudflare Turnstile siteverify, and locked email recipient.
 */
export function createContactHandler(deps: ContactHandlerDeps = {}) {
  const getEnv = deps.getEnv ?? defaultGetEnv;
  const now = deps.now ?? (() => Date.now());
  const getRateLimitStore = deps.getRateLimitStore ?? defaultGetRateLimitStore;
  const verifyTurnstile = deps.verifyTurnstile ?? defaultVerifyTurnstile;
  const sendEmail = deps.sendEmail ?? defaultSendEmail;

  return async (req: Request, context?: Context): Promise<Response> => {
    if (req.method !== 'POST') {
      return jsonResponse(405, { ok: false, error: 'Method Not Allowed' }, { Allow: 'POST' });
    }

    const allowedOrigin = getEnv('ALLOWED_ORIGIN') || PRODUCTION_ORIGIN;
    const allowLocalhost = getEnv('ALLOW_LOCALHOST') === 'true' || isLocalHttpRequest(req.url);

    // 1. Strict Origin check
    if (
      !isAllowedRequestOrigin(req, {
        allowedOrigin,
        allowLocalhost,
        requireOriginHeader: true,
      })
    ) {
      return jsonResponse(403, {
        ok: false,
        code: 'INVALID_ORIGIN',
        message: {
          en: 'Request origin is not permitted.',
          el: 'Η προέλευση του αιτήματος δεν επιτρέπεται.',
        },
      });
    }

    // 2. Stateless HMAC-SHA256 signed double-submit CSRF cookie check
    const csrfSecret = getEnv('CSRF_SECRET');
    if (!csrfSecret || csrfSecret.length < 16) {
      return jsonResponse(500, { ok: false, code: 'MISCONFIGURED', message: { en: 'Server configuration error.', el: 'Σφάλμα ρύθμισης διακομιστή.' } });
    }

    const cookieToken = extractCookieValue(req.headers.get('cookie'), [
      CSRF_COOKIE_PROD,
      CSRF_COOKIE_LOCAL,
    ]);
    const headerToken = req.headers.get('x-csrf-token');
    const currentNow = now();

    if (!verifyDoubleSubmitCsrf(cookieToken, headerToken, csrfSecret, currentNow)) {
      return jsonResponse(403, {
        ok: false,
        code: 'INVALID_CSRF',
        message: {
          en: 'Security token missing or expired. Please reload and try again.',
          el: 'Το διακριτικό ασφαλείας λείπει ή έληξε. Ανανεώστε τη σελίδα και δοκιμάστε ξανά.',
        },
      });
    }

    // Parse body safely
    let rawBody: Record<string, unknown>;
    try {
      rawBody = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse(400, {
        ok: false,
        code: 'BAD_JSON',
        message: { en: 'Invalid JSON payload.', el: 'Μη έγκυρη μορφή αιτήματος.' },
      });
    }

    // 3. Honeypot + minimum form dwell check (before calling external APIs)
    const honeypot = typeof rawBody.website_url === 'string' ? rawBody.website_url.trim() : '';
    const renderedAt = Number(rawBody.rendered_at);
    const dwellMs = Number.isFinite(renderedAt) ? currentNow - renderedAt : -1;

    if (honeypot.length > 0 || dwellMs < MIN_DWELL_MS || dwellMs > MAX_DWELL_MS) {
      return jsonResponse(400, {
        ok: false,
        code: 'BOT_SIGNAL',
        message: {
          en: 'Submission could not be verified. Please wait a moment and try again.',
          el: 'Δεν κατέστη δυνατή η επαλήθευση της υποβολής. Περιμένετε λίγο και δοκιμάστε ξανά.',
        },
      });
    }

    // 4. Server-side per-IP sliding-window rate limiting (3 / 15m, 10 / 24h)
    const clientIp = getClientIp(req, context);
    const ipKey = `ip_${crypto.createHash('sha256').update(clientIp).digest('hex')}`;
    const store = getRateLimitStore();
    const existingRaw = await store.get(ipKey, { type: 'json' });
    const existingTimestamps = Array.isArray(existingRaw)
      ? existingRaw.filter((t): t is number => typeof t === 'number' && t > currentNow - TWENTY_FOUR_HOURS_MS)
      : [];

    const recent15m = existingTimestamps.filter((t) => t > currentNow - FIFTEEN_MINUTES_MS);
    if (recent15m.length >= MAX_15M_REQUESTS) {
      const oldestIn15m = Math.min(...recent15m);
      const retryAfterSec = Math.max(1, Math.ceil((oldestIn15m + FIFTEEN_MINUTES_MS - currentNow) / 1000));
      return jsonResponse(
        429,
        {
          ok: false,
          code: 'RATE_LIMITED',
          retryAfter: retryAfterSec,
          message: {
            en: 'Too many messages sent recently. Please try again shortly.',
            el: 'Έγιναν πολλές αποστολές σε σύντομο χρόνο. Παρακαλούμε δοκιμάστε αργότερα.',
          },
        },
        { 'Retry-After': String(retryAfterSec) },
      );
    }

    if (existingTimestamps.length >= MAX_24H_REQUESTS) {
      const oldestIn24h = Math.min(...existingTimestamps);
      const retryAfterSec = Math.max(1, Math.ceil((oldestIn24h + TWENTY_FOUR_HOURS_MS - currentNow) / 1000));
      return jsonResponse(
        429,
        {
          ok: false,
          code: 'RATE_LIMITED',
          retryAfter: retryAfterSec,
          message: {
            en: 'Daily message limit reached. Please try again tomorrow.',
            el: 'Συμπληρώθηκε το ημερήσιο όριο αποστολών. Δοκιμάστε ξανά αύριο.',
          },
        },
        { 'Retry-After': String(retryAfterSec) },
      );
    }

    await store.setJSON(ipKey, [...existingTimestamps, currentNow]);

    // 5. Strip CRLF from header-bound fields and validate schema strictly
    const rawName = typeof rawBody.name === 'string' ? rawBody.name : '';
    const rawEmail = typeof rawBody.email === 'string' ? rawBody.email : '';
    const rawSubject = typeof rawBody.subject === 'string' ? rawBody.subject : '';
    const rawMessage = typeof rawBody.message === 'string' ? rawBody.message : '';
    const rawTurnstile =
      typeof rawBody['cf-turnstile-response'] === 'string'
        ? rawBody['cf-turnstile-response']
        : typeof rawBody.turnstileToken === 'string'
          ? rawBody.turnstileToken
          : '';

    // Reject explicit CRLF header injection attempts in header-bound inputs
    if (/[\r\n\0]/.test(rawEmail) || /[\r\n\0]/.test(rawSubject)) {
      return jsonResponse(400, {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: {
          en: 'Invalid header characters detected in form submission.',
          el: 'Εντοπίστηκαν μη επιτρεπτοί χαρακτήρες ελέγχου.',
        },
      });
    }

    const cleanName = stripCrlf(rawName);
    const cleanEmail = stripCrlf(rawEmail);
    const cleanSubject = stripCrlf(rawSubject);
    const cleanMessage = rawMessage.replace(/\0/g, '').trim();

    const parsed = ContactPayloadSchema.safeParse({
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      turnstileToken: rawTurnstile.trim(),
    });

    if (!parsed.success) {
      return jsonResponse(400, {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: {
          en: 'Please check the form fields and ensure Turnstile verification is completed.',
          el: 'Ελέγξτε τα πεδία της φόρμας και βεβαιωθείτε ότι ολοκληρώσατε την επαλήθευση.',
        },
      });
    }

    // 6. Server-side Cloudflare Turnstile siteverify (when TURNSTILE_SECRET_KEY is configured)
    const turnstileSecret = getEnv('TURNSTILE_SECRET_KEY');
    if (turnstileSecret) {
      if (!parsed.data.turnstileToken || parsed.data.turnstileToken === 'no-widget-configured') {
        return jsonResponse(400, {
          ok: false,
          code: 'TURNSTILE_FAILED',
          message: {
            en: 'Human verification failed. Please retry the Turnstile check.',
            el: 'Η επαλήθευση ανθρώπου απέτυχε. Δοκιμάστε ξανά.',
          },
        });
      }
      const turnstileOk = await verifyTurnstile({
        secret: turnstileSecret,
        token: parsed.data.turnstileToken,
        remoteIp: clientIp,
      });

      if (!turnstileOk) {
        return jsonResponse(400, {
          ok: false,
          code: 'TURNSTILE_FAILED',
          message: {
            en: 'Human verification failed. Please retry the Turnstile check.',
            el: 'Η επαλήθευση ανθρώπου απέτυχε. Δοκιμάστε ξανά.',
          },
        });
      }
    }

    // 7. Locked recipient + sanitized transactional email delivery
    const mailApiKey = getEnv('MAIL_API_KEY');
    if (!mailApiKey) {
      return jsonResponse(500, { ok: false, code: 'MISCONFIGURED', message: { en: 'Mail transport unconfigured.', el: 'Η υπηρεσία αποστολής δεν έχει ρυθμιστεί.' } });
    }

    const recipient = getEnv('CONTACT_RECIPIENT_EMAIL') || 'fotispastrakis@gmail.com';
    const senderEmail = getEnv('MAIL_SENDER_EMAIL') || 'noreply@wlon.netlify.app';
    const providerEnv = getEnv('MAIL_PROVIDER')?.toLowerCase();
    const provider: 'brevo' | 'resend' =
      providerEnv === 'resend' || mailApiKey.startsWith('re_') ? 'resend' : 'brevo';

    const escapedName = escapeHtml(parsed.data.name);
    const escapedEmail = escapeHtml(parsed.data.email);
    const escapedSubject = escapeHtml(parsed.data.subject);
    const escapedMessage = escapeHtml(parsed.data.message).replaceAll('\n', '<br />');

    const subjectLine = stripCrlf(`[ΩΛΟΝ 502 · ${parsed.data.subject}] ${parsed.data.name}`).slice(0, 180);

    try {
      await sendEmail(
        {
          recipient,
          senderEmail,
          replyToEmail: parsed.data.email,
          replyToName: parsed.data.name,
          subjectLine,
          textContent: [
            `ΩΛΟΝ 502 — Hardened Contact Dispatch`,
            `Name: ${escapedName}`,
            `Email: ${escapedEmail}`,
            `Subject: ${escapedSubject}`,
            ``,
            escapeHtml(parsed.data.message),
          ].join('\n'),
          htmlContent: [
            `<div style="font-family:sans-serif;line-height:1.6;color:#141414;">`,
            `<h2 style="margin:0 0 12px;">ΩΛΟΝ 502 — New Contact Dispatch</h2>`,
            `<p><strong>Name:</strong> ${escapedName}<br/>`,
            `<strong>Reply-To:</strong> ${escapedEmail}<br/>`,
            `<strong>Subject:</strong> ${escapedSubject}</p>`,
            `<hr style="border:none;border-top:1px solid #d4d3ce;margin:16px 0;" />`,
            `<p>${escapedMessage}</p>`,
            `</div>`,
          ].join(''),
          fields: {
            name: escapedName,
            email: escapedEmail,
            subject: parsed.data.subject,
            message: escapedMessage,
          },
        },
        { apiKey: mailApiKey, provider },
      );
    } catch {
      return jsonResponse(502, {
        ok: false,
        code: 'MAIL_FAILED',
        message: {
          en: 'Message delivery failed upstream. Please try again later.',
          el: 'Η παράδοση του μηνύματος απέτυχε. Παρακαλούμε δοκιμάστε αργότερα.',
        },
      });
    }

    return jsonResponse(200, {
      ok: true,
      message: {
        en: 'Your message has been delivered securely. Thank you.',
        el: 'Το μήνυμά σας παραδόθηκε με ασφάλεια. Ευχαριστούμε.',
      },
    });
  };
}

export default createContactHandler();
