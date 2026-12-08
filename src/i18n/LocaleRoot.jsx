import { useEffect, useState } from 'react';
import { getLocale, subscribeLocale } from '@/i18n/locale';

/**
 * Remounts the app when the language changes, so every resolveCopy() and date formatter
 * re-runs in the new language. Redux state (session, loaded data) survives the remount.
 */
function LocaleRoot({ children }) {
  const [locale, setLocaleState] = useState(getLocale);
  useEffect(() => subscribeLocale(setLocaleState), []);
  return <div key={locale} className="locale-root">{children}</div>;
}

export default LocaleRoot;
