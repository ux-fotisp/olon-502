import { hasAnalyticsConsent } from './cookie-consent';

export const GTM_CONTAINER_ID = 'GTM-KTVTPZV6';
const GTM_SCRIPT_ID = 'olon-gtm-script';
const GA_DISABLE_KEY = `ga-disable-${GTM_CONTAINER_ID}` as const;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __olonGtmBound?: boolean;
    __olonGtmLastPath?: string;
    [GA_DISABLE_KEY]?: boolean;
  }
}

function ensureGtag(): (...args: unknown[]) => void {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
  return window.gtag;
}

function clearAnalyticsCookies(): void {
  if (typeof document === 'undefined') return;
  const cookieNames = document.cookie
    .split(';')
    .map((part) => part.trim().split('=')[0])
    .filter((name) => name === '_ga' || name === '_gid' || name.startsWith('_ga_') || name.startsWith('_gat'));

  if (cookieNames.length === 0) return;

  const hostname = window.location.hostname;
  const domains = ['', hostname, `.${hostname}`];
  const parts = hostname.split('.');
  if (parts.length > 2) {
    const rootDomain = parts.slice(-2).join('.');
    domains.push(rootDomain, `.${rootDomain}`);
  }

  for (const name of cookieNames) {
    for (const domain of domains) {
      const domainAttr = domain ? `; Domain=${domain}` : '';
      try {
        document.cookie = `${name}=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/${domainAttr}; SameSite=Lax`;
      } catch {
        // Ignore cookie clearing errors in restricted sandboxes
      }
    }
  }
}

function injectGtmScript(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(GTM_SCRIPT_ID)) return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    'gtm.start': Date.now(),
    event: 'gtm.js',
  });

  const script = document.createElement('script');
  script.id = GTM_SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_CONTAINER_ID}`;
  document.head.appendChild(script);
}

function pushPageViewIfConsented(): void {
  if (!hasAnalyticsConsent()) return;
  const currentPath = `${window.location.pathname}${window.location.search}`;
  if (window.__olonGtmLastPath === currentPath) return;
  window.__olonGtmLastPath = currentPath;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'olon_page_view',
    page_path: currentPath,
    page_title: document.title,
    page_location: window.location.href,
  });
}

export function syncGtmConsent(): void {
  if (typeof window === 'undefined') return;
  const gtag = ensureGtag();
  const granted = hasAnalyticsConsent();

  gtag('consent', 'update', {
    analytics_storage: granted ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });

  if (granted) {
    window[GA_DISABLE_KEY] = false;
    injectGtmScript();
  } else {
    window[GA_DISABLE_KEY] = true;
    clearAnalyticsCookies();
  }
}

export function initGtmConsentBridge(): void {
  if (typeof window === 'undefined') return;
  if (window.__olonGtmBound) {
    syncGtmConsent();
    pushPageViewIfConsented();
    return;
  }

  window.__olonGtmBound = true;
  syncGtmConsent();
  pushPageViewIfConsented();

  window.addEventListener('olon:consent-change', () => {
    syncGtmConsent();
    pushPageViewIfConsented();
  });

  document.addEventListener('astro:page-load', () => {
    syncGtmConsent();
    pushPageViewIfConsented();
  });
}
