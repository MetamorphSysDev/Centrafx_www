import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getLocale, subscribeLocale } from '@/i18n/locale';

const LocaleContext = createContext(getLocale());

/**
 * Re-renders the tree when the language changes without remounting (preserves drafts/modals).
 * resolveCopy() still reads the module locale; this context forces React to refresh labels.
 */
function LocaleRoot({ children }) {
  const [locale, setLocaleState] = useState(getLocale);
  useEffect(() => subscribeLocale(setLocaleState), []);
  const value = useMemo(() => locale, [locale]);
  return (
    <LocaleContext.Provider value={value}>
      <div className="locale-root" lang={locale} data-locale={locale}>
        {children}
      </div>
    </LocaleContext.Provider>
  );
}

export function useLocaleContext() {
  return useContext(LocaleContext);
}

export default LocaleRoot;
