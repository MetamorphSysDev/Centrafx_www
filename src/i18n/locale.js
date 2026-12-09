/**
 * Locale state for tikker.trade (English + Arabic).
 * One source of truth: localStorage → <html lang dir> → subscribers (the app remounts on change).
 * Arabic is right-to-left but keeps Western digits (0–9) for prices, times and counts.
 */
export const LOCALES = Object.freeze(['en', 'ar']);
export const RTL_LOCALES = Object.freeze(['ar']);
const STORAGE_KEY = 'tikker.locale';

/** BCP-47 tags for Intl. `-u-nu-latn` forces Western digits in Arabic. */
export const INTL_LOCALE = Object.freeze({ en: 'en-GB', ar: 'ar-LB-u-nu-latn' });

const listeners = new Set();

function detect() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (LOCALES.includes(stored)) return stored;
  } catch {
    /* storage can be unavailable (private mode) */
  }
  const nav = typeof navigator !== 'undefined' ? String(navigator.language || '').toLowerCase() : '';
  return nav.startsWith('ar') ? 'ar' : 'en';
}

let current = detect();

export function getLocale() {
  return current;
}

export function isRtl(locale = current) {
  return RTL_LOCALES.includes(locale);
}

export function intlLocale(locale = current) {
  return INTL_LOCALE[locale] || INTL_LOCALE.en;
}

/** Sets <html lang dir> so CSS logical properties, fonts and screen readers follow the language. */
export function applyDocumentLocale(locale = current) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('lang', locale);
  root.setAttribute('dir', isRtl(locale) ? 'rtl' : 'ltr');
}

export function setLocale(next) {
  if (!LOCALES.includes(next) || next === current) return;
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
  applyDocumentLocale(next);
  listeners.forEach((fn) => fn(next));
}

export function subscribeLocale(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Keep locale in sync across tabs that share the same origin storage. */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY || !LOCALES.includes(event.newValue) || event.newValue === current) return;
    current = event.newValue;
    applyDocumentLocale(current);
    listeners.forEach((fn) => fn(current));
  });
}
