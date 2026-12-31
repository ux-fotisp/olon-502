import crypto from 'node:crypto';
import { z } from 'zod';
import {
  DEFAULT_SENDER_EMAIL,
  MailUnavailableError,
  buildFormattedEmailPayload,
  dispatchCloudflareEmail,
} from './mail.ts';
import type { EmailBindingLike, EmailDispatchInput } from './mail.ts';
import {
  CSRF_COOKIE_LOCAL,
  CSRF_COOKIE_PROD,
  PRODUCTION_ORIGIN,
  extractCookieValue,
  hasHeaderControlChars,
  isAllowedRequestOrigin,
  isLocalHttpRequest,
  issueSignedCsrfToken,
  jsonResponse,
  resolveCsrfSecret,
  sanitizeHeaderValue,
  verifyDoubleSubmitCsrf,
} from './security.ts';

export const ALLOWED_SUBJECTS = ['General', 'Exhibition', 'Licensing', 'Collaboration'] as const;
export type AllowedSubject = (typeof ALLOWED_SUBJECTS)[number];

const EMAIL_RFC_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const MAX_15M_REQUESTS = 3;
const MAX_24H_REQUESTS = 10;
const MIN_DWELL_MS = 3000;
const MAX_DWELL_MS = 24 * 60 * 60 * 1000;
const MAX_RATE_LIMIT_KEYS = 2000;

export interface RateLimitStore {
  get: (key: string) => Promise<number[] | null>;
  set: (key: string, value: number[]) => Promise<void>;
}

const isolateRateLimitMap = new Map<string, number[]>();

export function createIsolateRateLimitStore(): RateLimitStore {
  return {
    get: async (key) => isolateRateLimitMap.get(key) ?? null,
    set: async (key, value) => {
      if (isolateRateLimitMap.size >= MAX_RATE_LIMIT_KEYS && !isolateRateLimitMap.has(key)) {
        const oldestKey = isolateRateLimitMap.keys().next().value;
        if (oldestKey) isolateRateLimitMap.delete(oldestKey);
      }
      isolateRateLimitMap.set(key, value);
    },
  };
}

export interface CsrfHandlerDeps {
  getEnv: (key: string) => string | undefined;
  now?: () => number;
}

export interface ContactHandlerDeps {
  getEnv: (key: string) => string | undefined;
  getEmailBinding: () => EmailBindingLike | undefined;
  now?: () => number;
  getRateLimitStore?: () => RateLimitStore;
  verifyTurnstile?: (args: {
    secret: string;
    token: string;
    remoteIp: string;
  }) => Promise<boolean>;
  sendEmail?: (
    emailBinding: EmailBindingLike | undefined,
    payload: EmailDispatchInput,
    options: { senderEmail?: string },
  ) => Promise<{ delivered: true; transport: 'cloudflare'; messageId?: string }>;
}

export interface NewsletterHandlerDeps {
  getEnv: (key: string) => string | undefined;
  now?: () => number;
}

const ContactPayloadSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().max(254).regex(EMAIL_RFC_REGEX),
  subject: z.enum(ALLOWED_SUBJECTS),
  message: z.string().trim().min(10).max(2500),
  turnstileToken: z.string().trim().max(2048).optional().default(''),
});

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

function getClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const xff = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (xff) return xff;
  return 'unknown';
}

function isPreviewAllowed(getEnv: (key: string) => string | undefined): boolean {
  return getEnv('ALLOW_WORKERS_PREVIEW') === 'true';
}

export function createCsrfHandler(deps: CsrfHandlerDeps) {
  const now = deps.now ?? (() => Date.now());

  return async (req: Request): Promise<Response> => {
    if (req.method !== 'GET') {
      return jsonResponse(405, { ok: false, error: 'Method Not Allowed' }, { Allow: 'GET' });
    }

    const allowedOrigin = deps.getEnv('ALLOWED_ORIGIN') || PRODUCTION_ORIGIN;
    const localHttp = isLocalHttpRequest(req.url);
    const allowLocalhost = deps.getEnv('ALLOW_LOCALHOST') === 'true' || localHttp;

    if (
      !isAllowedRequestOrigin(req, {
        allowedOrigin,
        allowLocalhost,
        requireOriginHeader: false,
        allowWorkersPreview: isPreviewAllowed(deps.getEnv),
      })
    ) {
      return jsonResponse(403, { ok: false, error: 'Origin rejected' });
    }

    const csrfSecret = resolveCsrfSecret(deps.getEnv, localHttp);
    if (!csrfSecret) {
      return jsonResponse(500, { ok: false, error: 'Server CSRF configuration missing' });
    }

    const { token, issuedAt } = issueSignedCsrfToken(csrfSecret, now());
    const cookieName = localHttp ? CSRF_COOKIE_LOCAL : CSRF_COOKIE_PROD;
    const secureFlag = localHttp ? '' : ' Secure;';
    const cookieHeader = `${cookieName}=${token}; HttpOnly;${secureFlag} SameSite=Strict; Path=/; Max-Age=3600`;

    return jsonResponse(
      200,
      {
        csrfToken: token,
        issuedAt,
      },
      {
        'Set-Cookie': cookieHeader,
      },
    );
  };
}

/**
 * Hardened Cloudflare Workers contact handler with origin verification,
 * signed double-submit CSRF cookie, honeypot + dwell time gate, isolate-scoped
 * sliding-window rate limit, zod schema + control-char/HTML sanitization,
 * Turnstile verification, and fail-closed `env.EMAIL.send()`.
 */
export function createContactHandler(deps: ContactHandlerDeps) {
  const now = deps.now ?? (() => Date.now());
  const getRateLimitStore = deps.getRateLimitStore ?? createIsolateRateLimitStore;
  const verifyTurnstile = deps.verifyTurnstile ?? defaultVerifyTurnstile;
  const sendEmail = deps.sendEmail ?? dispatchCloudflareEmail;

  return async (req: Request): Promise<Response> => {
    if (req.method !== 'POST') {
      return jsonResponse(405, { ok: false, error: 'Method Not Allowed' }, { Allow: 'POST' });
    }

    const allowedOrigin = deps.getEnv('ALLOWED_ORIGIN') || PRODUCTION_ORIGIN;
    const localHttp = isLocalHttpRequest(req.url);
    const allowLocalhost = deps.getEnv('ALLOW_LOCALHOST') === 'true' || localHttp;

    if (
      !isAllowedRequestOrigin(req, {
        allowedOrigin,
        allowLocalhost,
        requireOriginHeader: true,
        allowWorkersPreview: isPreviewAllowed(deps.getEnv),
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

    const csrfSecret = resolveCsrfSecret(deps.getEnv, localHttp);
    if (!csrfSecret) {
      return jsonResponse(500, {
        ok: false,
        code: 'MISCONFIGURED',
        message: { en: 'Server configuration error.', el: 'Σφάλμα ρύθμισης διακομιστή.' },
      });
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

    const clientIp = getClientIp(req);
    const ipKey = `ip_${crypto.createHash('sha256').update(clientIp).digest('hex')}`;
    const store = getRateLimitStore();
    const existingRaw = await store.get(ipKey);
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

    await store.set(ipKey, [...existingTimestamps, currentNow]);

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

    if (hasHeaderControlChars(rawEmail) || hasHeaderControlChars(rawSubject)) {
      return jsonResponse(400, {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: {
          en: 'Invalid header characters detected in form submission.',
          el: 'Εντοπίστηκαν μη επιτρεπτοί χαρακτήρες ελέγχου.',
        },
      });
    }

    const cleanName = sanitizeHeaderValue(rawName);
    const cleanEmail = sanitizeHeaderValue(rawEmail);
    const cleanSubject = sanitizeHeaderValue(rawSubject);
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

    const turnstileSecret = deps.getEnv('TURNSTILE_SECRET_KEY');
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

    const recipient = (deps.getEnv('CONTACT_RECIPIENT_EMAIL') ?? '').trim();
    const senderEmail = (deps.getEnv('CONTACT_SENDER_EMAIL') ?? '').trim() || DEFAULT_SENDER_EMAIL;
    const emailBinding = deps.getEmailBinding();

    if (!emailBinding || !recipient) {
      return jsonResponse(503, {
        ok: false,
        code: 'MAIL_UNAVAILABLE',
        message: {
          en: 'Direct mail delivery is temporarily unavailable. Please use the fallback email link or try again later.',
          el: 'Η άμεση αποστολή email δεν είναι διαθέσιμη αυτή τη στιγμή. Χρησιμοποιήστε τον εναλλακτικό σύνδεσμο email ή δοκιμάστε αργότερα.',
        },
      });
    }

    const payload = buildFormattedEmailPayload({
      recipient,
      senderEmail,
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });

    try {
      await sendEmail(emailBinding, payload, { senderEmail });
    } catch (err) {
      if (err instanceof MailUnavailableError) {
        return jsonResponse(503, {
          ok: false,
          code: 'MAIL_UNAVAILABLE',
          message: {
            en: 'Direct mail delivery is temporarily unavailable. Please use the fallback email link or try again later.',
            el: 'Η άμεση αποστολή email δεν είναι διαθέσιμη αυτή τη στιγμή. Χρησιμοποιήστε τον εναλλακτικό σύνδεσμο email ή δοκιμάστε αργότερα.',
          },
        });
      }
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

/**
 * Explicit fail-closed disposition for `/api/newsletter`.
 * Cloudflare Workers Email Service Free is transactional-only (no bulk lists).
 * Never calls `env.EMAIL.send()`.
 */
export function createNewsletterHandler(deps: NewsletterHandlerDeps) {
  const now = deps.now ?? (() => Date.now());

  return async (req: Request): Promise<Response> => {
    if (req.method !== 'POST') {
      return jsonResponse(405, { ok: false, error: 'Method Not Allowed' }, { Allow: 'POST' });
    }

    const allowedOrigin = deps.getEnv('ALLOWED_ORIGIN') || PRODUCTION_ORIGIN;
    const localHttp = isLocalHttpRequest(req.url);
    const allowLocalhost = deps.getEnv('ALLOW_LOCALHOST') === 'true' || localHttp;

    if (
      !isAllowedRequestOrigin(req, {
        allowedOrigin,
        allowLocalhost,
        requireOriginHeader: true,
        allowWorkersPreview: isPreviewAllowed(deps.getEnv),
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

    const csrfSecret = resolveCsrfSecret(deps.getEnv, localHttp);
    if (!csrfSecret) {
      return jsonResponse(500, {
        ok: false,
        code: 'MISCONFIGURED',
        message: { en: 'Server configuration error.', el: 'Σφάλμα ρύθμισης διακομιστή.' },
      });
    }

    const cookieToken = extractCookieValue(req.headers.get('cookie'), [
      CSRF_COOKIE_PROD,
      CSRF_COOKIE_LOCAL,
    ]);
    const headerToken = req.headers.get('x-csrf-token');
    if (!verifyDoubleSubmitCsrf(cookieToken, headerToken, csrfSecret, now())) {
      return jsonResponse(403, {
        ok: false,
        code: 'INVALID_CSRF',
        message: {
          en: 'Security token missing or expired. Please reload and try again.',
          el: 'Το διακριτικό ασφαλείας λείπει ή έληξε. Ανανεώστε τη σελίδα και δοκιμάστε ξανά.',
        },
      });
    }

    let rawBody: Record<string, unknown> = {};
    try {
      rawBody = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse(400, {
        ok: false,
        code: 'BAD_JSON',
        message: { en: 'Invalid JSON payload.', el: 'Μη έγκυρη μορφή αιτήματος.' },
      });
    }

    const honeypot =
      typeof rawBody.bot_field === 'string'
        ? rawBody.bot_field.trim()
        : typeof rawBody.website_url === 'string'
          ? rawBody.website_url.trim()
          : '';
    if (honeypot.length > 0) {
      return jsonResponse(400, {
        ok: false,
        code: 'BOT_SIGNAL',
        message: {
          en: 'Submission could not be verified.',
          el: 'Δεν κατέστη δυνατή η επαλήθευση της υποβολής.',
        },
      });
    }

    return jsonResponse(503, {
      ok: false,
      code: 'NEWSLETTER_DISABLED',
      message: {
        en: 'Email list subscriptions are disabled on the zero-cost transactional mail setup. Follow /rss.xml or send a note via /about#contact.',
        el: 'Οι εγγραφές λίστας email είναι απενεργοποιημένες στο δωρεάν σχήμα συναλλακτικού ταχυδρομείου. Ακολουθήστε το /rss.xml ή στείλτε μήνυμα από το /about#contact.',
      },
    });
  };
}
