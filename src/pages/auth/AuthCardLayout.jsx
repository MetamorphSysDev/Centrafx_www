import { resolveCopy } from '@/utils/helpers/copy';
import BrandMark from '@/components/brand/BrandMark';
import { formatBeirutDay, formatBeirutTime } from '@/utils/helpers/date';
import LanguageToggle from '@/components/common/LanguageToggle';

function datelineNow() {
  const now = new Date();
  return `${formatBeirutDay(now)} · ${formatBeirutTime(now)} ${resolveCopy('common.beirut')}`;
}

const FACTS = [
  { spanKey: 'authScreens.yourSignals', strongKey: 'authScreens.signalsStatus' },
  { spanKey: 'authScreens.yourCalendar', strongKey: 'authScreens.calendarStatus' },
  { spanKey: 'authScreens.community', strongKey: 'authScreens.communityStatus' },
];

function AuthCardLayout({ titleKey, subtitleKey, title, subtitle, aside, children }) {
  return (
    <div className="auth-layout">
      <aside className="auth-layout__brand">
        <div className="auth-layout__dateline">
          <span>{datelineNow()}</span>
          <span>{resolveCopy('authScreens.inviteOnly')}</span>
        </div>

        <div className="auth-layout__masthead">
          <BrandMark className="auth-layout__brandmark" />
          <p className="auth-layout__desk">{resolveCopy('brand.desk')}</p>
          <p className="auth-layout__lede">{resolveCopy('authScreens.brandBody')}</p>
        </div>

        {aside || null}

        <ul className="auth-layout__facts">
          {FACTS.map((fact) => (
            <li key={fact.spanKey} className="auth-layout__fact">
              <span>{resolveCopy(fact.spanKey)}</span>
              <strong>{resolveCopy(fact.strongKey)}</strong>
            </li>
          ))}
        </ul>
      </aside>

      <div className="auth-layout__card">
        <LanguageToggle className="auth-layout__lang" />
        <div className="auth-layout__mobile-mast" aria-hidden="true">
          <BrandMark />
          <span className="auth-layout__desk">{resolveCopy('brand.desk')}</span>
        </div>
        <header className="auth-layout__header">
          <h1 className="auth-layout__title">{title || resolveCopy(titleKey)}</h1>
          <p className="auth-layout__subtitle">{subtitle || (subtitleKey ? resolveCopy(subtitleKey) : resolveCopy('brand.tagline'))}</p>
        </header>
        {children}
      </div>
    </div>
  );
}

export default AuthCardLayout;
