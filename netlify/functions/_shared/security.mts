import crypto from 'node:crypto';

export const PRODUCTION_ORIGIN = 'https://olon.fotisp.gr';
export const NETLIFY_PRODUCTION_ORIGIN = 'https://wlon.netlify.app';
export const SECONDARY_PRODUCTION_ORIGIN = 'https://olon-502.netlify.app';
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

function isKnownNetlifyDeployOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    if (u.protocol !== 'https:') return false;
    return (
      u.origin === PRODUCTION_ORIGIN ||
      u.origin === NETLIFY_PRODUCTION_ORIGIN ||
      u.origin === SECONDARY_PRODUCTION_ORIGIN ||
      /^[a-z0-9-]+--(?:wlon|olon-502)\.netlify\.app$/i.test(u.hostname)
    );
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
 * Resolves CSRF_SECRET from env; derives deterministic fallback only when running on default Netlify runtime without explicit secret.
 */
export function resolveCsrfSecret(
  getEnv: (key: string) => string | undefined,
  allowRuntimeFallback: boolean,
): string | null {
  const configured = getEnv('CSRF_SECRET');
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!allowRuntimeFallback) return null;
  const seed = getEnv('SITE_ID') || getEnv('DEPLOY_ID') || 'olon-502-wlon-runtime-csrf-seed';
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

  if (candidate === opts.allowedOrigin || isKnownNetlifyDeployOrigin(candidate)) {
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
 * Strips CR, LF, and NUL characters to prevent SMTP / HTTP header injection.
 */
export function stripCrlf(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim();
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
