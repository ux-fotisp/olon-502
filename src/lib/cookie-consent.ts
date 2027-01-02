export type CookieConsentMode = 'necessary' | 'all' | 'custom';

export interface CookieConsentRecord {
  v: 2;
  mode: CookieConsentMode;
  necessary: true;
  external: boolean;
  analytics: boolean;
  updatedAt: string;
}

export const CONSENT_STORAGE_KEY = 'olon_cookie_consent';
const CONSENT_MAX_AGE_SEC = 15552000; // 180 days

export function getCookieConsent(): CookieConsentRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Omit<Partial<CookieConsentRecord>, 'v'> & { v?: number };
    if (
      parsed &&
      (parsed.v === 1 || parsed.v === 2) &&
      typeof parsed.external === 'boolean' &&
      (parsed.mode === 'necessary' || parsed.mode === 'all' || parsed.mode === 'custom')
    ) {
      // Legacy v1 records have no analytics field; never silently opt existing users into analytics.
      const analytics = parsed.v === 2 && typeof parsed.analytics === 'boolean' ? parsed.analytics : false;
      return {
        v: 2,
        mode: parsed.mode,
        necessary: true,
        external: parsed.external,
        analytics,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
  } catch {
    // Ignore storage read errors in restricted sandboxes
  }
  return null;
}

export function hasExternalConsent(): boolean {
  const record = getCookieConsent();
  return record?.external === true;
}

export function hasAnalyticsConsent(): boolean {
  const record = getCookieConsent();
  return record?.analytics === true;
}

export function saveCookieConsent(
  external: boolean,
  mode: CookieConsentMode = external ? 'all' : 'necessary',
  analytics?: boolean,
): CookieConsentRecord {
  const resolvedAnalytics =
    typeof analytics === 'boolean'
      ? analytics
      : mode === 'all'
        ? true
        : mode === 'necessary'
          ? false
          : hasAnalyticsConsent();

  const record: CookieConsentRecord = {
    v: 2,
    mode,
    necessary: true,
    external,
    analytics: resolvedAnalytics,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota errors
    }

    try {
      const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${CONSENT_STORAGE_KEY}=${record.mode}; Max-Age=${CONSENT_MAX_AGE_SEC}; Path=/; SameSite=Lax${secureFlag}`;
    } catch {
      // Ignore cookie write errors
    }

    window.dispatchEvent(new CustomEvent<CookieConsentRecord>('olon:consent-change', { detail: record }));
  }

  return record;
}

export function openCookiePreferences(): void {
  if (typeof document === 'undefined') return;
  const dialog = document.getElementById('gdpr-preferences-dialog') as HTMLDialogElement | null;
  if (!dialog) return;
  const toggle = document.getElementById('gdpr-external-toggle') as HTMLInputElement | null;
  if (toggle) {
    toggle.checked = hasExternalConsent();
  }
  const analyticsToggle = document.getElementById('gdpr-analytics-toggle') as HTMLInputElement | null;
  if (analyticsToggle) {
    analyticsToggle.checked = hasAnalyticsConsent();
  }
  if (!dialog.open) {
    dialog.showModal();
  }
}
