import crypto from 'node:crypto';

export const PRODUCTION_ORIGIN = 'https://olon502.com';
export const WWW_PRODUCTION_ORIGIN = 'https://www.olon502.com';
export const CSRF_COOKIE_PROD = '__Host-olon_csrf';
export const CSRF_COOKIE_LOCAL = 'olon_csrf';

export const FUNCTION_SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
};

export interface OriginPolicyOptions {
  allowedOrigin: string;
  allowLocalhost: boolean;
  requireOriginHeader: boolean;
  allowWorkersPreview?: boolean;
}

function isLocalhostOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    return (
      u.protocol === 'http:' &&
      (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

function isAllowedCloudflareOrigin(origin: string, allowWorkersPreview: boolean): boolean {
  try {
    const u = new URL(origin);
    if (u.protocol !== 'https:') return false;
    if (u.origin === PRODUCTION_ORIGIN || u.origin === WWW_PRODUCTION_ORIGIN) {
      return true;
    }
    if (allowWorkersPreview && /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.workers\.dev$/i.test(u.hostname)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isLocalHttpRequest(reqUrl: string): boolean {
  try {
    const u = new URL(reqUrl);
    return (
      u.protocol === 'http:' &&
      (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

/**
 * Resolves CSRF_SECRET from Worker env. Fails closed if missing outside local dev.
 */
export function resolveCsrfSecret(
  getEnv: (key: string) => string | undefined,
  allowLocalFallback: boolean,
): string | null {
  const configured = getEnv('CSRF_SECRET');
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!allowLocalFallback) return null;
  const seed = 'olon-502-local-dev-csrf-seed-only';
  return crypto.createHash('sha256').update(`olon502:${seed}`).digest('hex');
}

/**
 * Validates request Origin (or Referer when Origin is optional on GET).
 */
export function isAllowedRequestOrigin(req: Request, opts: OriginPolicyOptions): boolean {
  const originHeader = req.headers.get('origin');
  const refererHeader = req.headers.get('referer');

  let candidate = originHeader;
  if (!candidate && !opts.requireOriginHeader && refererHeader) {
    try {
      candidate = new URL(refererHeader).origin;
    } catch {
      return false;
    }
  }

  if (!candidate) {
    return !opts.requireOriginHeader;
  }

  if (
    candidate === opts.allowedOrigin ||
    isAllowedCloudflareOrigin(candidate, Boolean(opts.allowWorkersPreview))
  ) {
    return true;
  }

  if (opts.allowLocalhost && isLocalhostOrigin(candidate)) {
    return true;
  }

  return false;
}

/**
 * Signs a 256-bit cryptographic nonce + timestamp using HMAC-SHA256.
 */
export function issueSignedCsrfToken(
  secret: string,
  nowMs: number = Date.now(),
): { token: string; issuedAt: number } {
  const nonce = crypto.randomBytes(32).toString('hex');
  const ts = String(nowMs);
  const payload = `${nonce}.${ts}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return {
    token: `${payload}.${sig}`,
    issuedAt: nowMs,
  };
}

/**
 * Extracts a named cookie value from the Cookie request header.
 */
export function extractCookieValue(cookieHeader: string | null, names: string[]): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  const found = new Map<string, string>();
  for (const part of pairs) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) found.set(key, val);
  }
  for (const name of names) {
    const v = found.get(name);
    if (v) return v;
  }
  return null;
}

/**
 * Constant-time HMAC-SHA256 signature verification and double-submit equality check.
 */
export function verifyDoubleSubmitCsrf(
  cookieToken: string | null,
  headerToken: string | null,
  secret: string,
  nowMs: number = Date.now(),
  maxAgeMs: number = 3_600_000,
): boolean {
  if (!cookieToken || !headerToken || !secret) return false;
  if (cookieToken.length > 512 || headerToken.length > 512) return false;

  const cookieBuf = Buffer.from(cookieToken, 'utf8');
  const headerBuf = Buffer.from(headerToken, 'utf8');
  if (cookieBuf.length !== headerBuf.length) return false;
  if (!crypto.timingSafeEqual(cookieBuf, headerBuf)) return false;

  const parts = cookieToken.split('.');
  if (parts.length !== 3) return false;
  const [nonce, tsStr, sig] = parts;

  if (!/^[a-f0-9]{64}$/.test(nonce)) return false;
  if (!/^\d{10,16}$/.test(tsStr)) return false;
  if (!/^[a-f0-9]{64}$/.test(sig)) return false;

  const issuedAt = Number(tsStr);
  if (!Number.isFinite(issuedAt)) return false;
  if (nowMs - issuedAt > maxAgeMs || issuedAt - nowMs > 60_000) return false;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${nonce}.${tsStr}`)
    .digest('hex');

  const sigBuf = Buffer.from(sig, 'hex');
  const expectedBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

/**
 * Strips CR, LF, NUL, and ASCII control characters to prevent SMTP / HTTP header injection.
 */
export function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\x00-\x1F\x7F]+/g, ' ').trim();
}

/**
 * Backwards-compatible alias for CR/LF/NUL/control-char stripping.
 */
export function stripCrlf(value: string): string {
  return sanitizeHeaderValue(value);
}

/**
 * Returns true if a string contains CR, LF, NUL, or ASCII control characters.
 */
export function hasHeaderControlChars(value: string): boolean {
  return /[\x00-\x1F\x7F]/.test(value);
}

/**
 * Neutralizes HTML special characters before email template rendering.
 */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...FUNCTION_SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}
