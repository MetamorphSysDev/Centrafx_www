import clsx from 'clsx';
import { useLocale } from '@/i18n/useLocale';
import { resolveCopy } from '@/utils/helpers/copy';

/** Shows the *other* language in its own script: "ع" in English, "EN" in Arabic. */
function LanguageToggle({ className }) {
  const { locale, toggle } = useLocale();
  const target = locale === 'ar' ? 'en' : 'ar';
  return (
    <button
      type="button"
      className={clsx('lang-toggle', className)}
      onClick={toggle}
      lang={target}
      aria-label={resolveCopy('i18n.switchTo')}
      title={resolveCopy('i18n.switchTo')}
    >
      {target === 'ar' ? 'ع' : 'EN'}
    </button>
  );
}

export default LanguageToggle;
