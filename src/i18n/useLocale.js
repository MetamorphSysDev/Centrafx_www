import { useCallback, useEffect, useState } from 'react';
import { getLocale, isRtl, setLocale, subscribeLocale } from '@/i18n/locale';

export function useLocale() {
  const [locale, setState] = useState(getLocale);
  useEffect(() => subscribeLocale(setState), []);
  const toggle = useCallback(() => setLocale(getLocale() === 'ar' ? 'en' : 'ar'), []);
  return { locale, rtl: isRtl(locale), setLocale, toggle };
}
