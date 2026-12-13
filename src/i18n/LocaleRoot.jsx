import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getLocale, subscribeLocale } from '@/i18n/locale';

const LocaleContext = createContext(getLocale());

/**
 * Remounts the app tree when the language changes. resolveCopy() reads the module locale, and most
 * components (header, sidebar, route pages) never re-render on a context change alone, so a plain
 * re-render left the chrome in the old language. Redux state lives outside the tree and survives.
 */
function LocaleRoot({ children }) {
  const [locale, setLocaleState] = useState(getLocale);
  useEffect(() => subscribeLocale(setLocaleState), []);
  const value = useMemo(() => locale, [locale]);
  return (
    <LocaleContext.Provider value={value}>
      <div key={locale} className="locale-root" lang={locale} data-locale={locale}>
        {children}
      </div>
    </LocaleContext.Provider>
  );
}

export function useLocaleContext() {
  return useContext(LocaleContext);
}

export default LocaleRoot;
