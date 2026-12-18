import type { Context } from '@netlify/functions';
import {
  CSRF_COOKIE_LOCAL,
  CSRF_COOKIE_PROD,
  PRODUCTION_ORIGIN,
  isAllowedRequestOrigin,
  isLocalHttpRequest,
  issueSignedCsrfToken,
  jsonResponse,
  resolveCsrfSecret,
} from './_shared/security.mts';

export interface CsrfHandlerDeps {
  getEnv?: (key: string) => string | undefined;
  now?: () => number;
}

function defaultGetEnv(key: string): string | undefined {
  const netlifyEnv = (globalThis as { Netlify?: { env?: { get?: (k: string) => string | undefined } } }).Netlify?.env;
  return netlifyEnv?.get?.(key) ?? process.env[key];
}

/**
 * Issues a stateless HMAC-SHA256 signed double-submit CSRF cookie and matching JSON token.
 */
export function createCsrfHandler(deps: CsrfHandlerDeps = {}) {
  const getEnv = deps.getEnv ?? defaultGetEnv;
  const allowRuntimeFallback = !deps.getEnv;
  const now = deps.now ?? (() => Date.now());

  return async (req: Request, _context?: Context): Promise<Response> => {
    if (req.method !== 'GET') {
      return jsonResponse(405, { ok: false, error: 'Method Not Allowed' }, { Allow: 'GET' });
    }

    const allowedOrigin = getEnv('ALLOWED_ORIGIN') || PRODUCTION_ORIGIN;
    const allowLocalhost = getEnv('ALLOW_LOCALHOST') === 'true' || isLocalHttpRequest(req.url);

    if (
      !isAllowedRequestOrigin(req, {
        allowedOrigin,
        allowLocalhost,
        requireOriginHeader: false,
      })
    ) {
      return jsonResponse(403, { ok: false, error: 'Origin rejected' });
    }

    const csrfSecret = resolveCsrfSecret(getEnv, allowRuntimeFallback);
    if (!csrfSecret) {
      return jsonResponse(500, { ok: false, error: 'Server CSRF configuration missing' });
    }

    const { token, issuedAt } = issueSignedCsrfToken(csrfSecret, now());
    const localHttp = isLocalHttpRequest(req.url);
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

export default createCsrfHandler();
