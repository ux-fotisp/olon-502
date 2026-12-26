import el from './el.json';
import en from './en.json';

export type Locale = 'el' | 'en';
export const LOCALE_STORAGE_KEY = 'olon-lang';

export const translations = {
  el,
  en,
} as const;

export function lookupKey(locale: Locale, key: string): string | null {
  const parts = key.split('.');
  let current: unknown = translations[locale];
  for (const part of parts) {
    if (!current || typeof current !== 'object' || !(part in current)) {
      return null;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : null;
}

export function getActiveLocale(): Locale {
  if (typeof document === 'undefined') return 'el';
  const fixed = document.documentElement.getAttribute('data-route-locale');
  if (fixed === 'en' || fixed === 'el') return fixed;
  return document.documentElement.lang === 'en' ? 'en' : 'el';
}

export function applyLocale(locale: Locale, persist = true): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const fixed = root.getAttribute('data-route-locale');
  const effectiveLocale: Locale = fixed === 'en' || fixed === 'el' ? fixed : locale;

  root.lang = effectiveLocale;
  root.setAttribute('data-lang', effectiveLocale);

  if (persist) {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage restrictions
    }
  }

  const nextTitle = root.getAttribute(effectiveLocale === 'el' ? 'data-title-el' : 'data-title-en');
  if (nextTitle) {
    document.title = nextTitle;
  }

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((elNode) => {
    const key = elNode.dataset.i18n;
    if (!key) return;
    const translated = lookupKey(effectiveLocale, key);
    if (translated !== null) {
      elNode.textContent = translated;
    }
  });

  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((inputNode) => {
    const key = inputNode.dataset.i18nPlaceholder;
    if (!key) return;
    const translated = lookupKey(effectiveLocale, key);
    if (translated !== null) {
      inputNode.placeholder = translated;
    }
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((node) => {
    const key = node.dataset.i18nAria;
    if (!key) return;
    const translated = lookupKey(effectiveLocale, key);
    if (translated !== null) {
      node.setAttribute('aria-label', translated);
    }
  });

  document.querySelectorAll<HTMLAnchorElement>('[data-locale-href-el][data-locale-href-en]').forEach((anchor) => {
    const nextHref = effectiveLocale === 'en' ? anchor.dataset.localeHrefEn : anchor.dataset.localeHrefEl;
    if (nextHref) {
      anchor.href = nextHref;
    }
  });

  document.querySelectorAll<HTMLElement>('[data-set-lang]').forEach((btn) => {
    const target = btn.dataset.setLang;
    const isActive = target === effectiveLocale;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.classList.toggle('is-active', isActive);
  });

  window.dispatchEvent(new CustomEvent('olon:lang-change', { detail: { lang: effectiveLocale } }));
}
