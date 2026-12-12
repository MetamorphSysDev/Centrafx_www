import { UI_COPY } from '@/app/constants/ui-constants';
import { UI_COPY_AR } from '@/i18n/ui-copy-ar';
import { getLocale } from '@/i18n/locale';
import { useLocale } from '@/i18n/useLocale';

const TABLES = { en: UI_COPY, ar: UI_COPY_AR };

/** Looks up a copy key in the current language, falling back to English, then to the key itself. */
export function resolveCopy(key, vars = {}) {
  if (key == null || key === '') return '';
  const locale = getLocale();
  const table = TABLES[locale] || UI_COPY;
  // Plural forms: when vars.n is a number, `${key}.${category}` (CLDR: zero/one/two/few/many/other) wins if defined.
  let pluralKey = null;
  if (typeof vars.n === 'number') {
    const category = new Intl.PluralRules(locale === 'ar' ? 'ar' : 'en').select(vars.n);
    const candidate = `${key}.${category}`;
    if (table[candidate] != null) pluralKey = candidate;
  }
  const raw = (pluralKey && table[pluralKey]) ?? table[key] ?? UI_COPY[key] ?? key;
  return String(raw).replace(/\{(\w+)\}/g, (_, token) =>
    vars[token] != null ? String(vars[token]) : `{${token}}`
  );
}

/** True when a key has its own translation in the current language (used by the coverage check). */
export function hasCopy(key) {
  const table = TABLES[getLocale()] || UI_COPY;
  return Object.prototype.hasOwnProperty.call(table, key);
}

export function useCopy() {
  useLocale();
  return { t: resolveCopy, resolveCopy };
}
