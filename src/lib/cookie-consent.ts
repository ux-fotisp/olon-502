export type CookieConsentMode = 'necessary' | 'all' | 'custom';

export interface CookieConsentRecord {
  v: 1;
  mode: CookieConsentMode;
  necessary: true;
  external: boolean;
  updatedAt: string;
}

export const CONSENT_STORAGE_KEY = 'olon_cookie_consent';
const CONSENT_MAX_AGE_SEC = 15552000; // 180 days

export function getCookieConsent(): CookieConsentRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentRecord>;
    if (
      parsed &&
      parsed.v === 1 &&
      typeof parsed.external === 'boolean' &&
      (parsed.mode === 'necessary' || parsed.mode === 'all' || parsed.mode === 'custom')
    ) {
      return {
        v: 1,
        mode: parsed.mode,
        necessary: true,
        external: parsed.external,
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

export function saveCookieConsent(
  external: boolean,
  mode: CookieConsentMode = external ? 'all' : 'necessary',
): CookieConsentRecord {
  const record: CookieConsentRecord = {
    v: 1,
    mode,
    necessary: true,
    external,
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
  if (!dialog.open) {
    dialog.showModal();
  }
}
