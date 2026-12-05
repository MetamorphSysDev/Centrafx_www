import { resolveCopy } from '@/utils/helpers/copy';
import logo from '@/assets/logo/centrafx-logo.jpg';
import { BRAND_TAGLINE } from '@/app/constants/app-constants';

function AuthCardLayout({ titleKey, subtitleKey, children }) {
  return (
    <div className="auth-layout">
      <aside className="auth-layout__brand">
        <img src={logo} alt="CentraFX" className="auth-layout__logo" />
        <div>
          <h1>{resolveCopy('authScreens.brandTitle')}</h1>
          <p>{resolveCopy('authScreens.brandBody')}</p>
        </div>
        <div className="auth-layout__facts">
          <AuthFact spanKey="authScreens.yourSignals" strongKey="authScreens.signalsStatus" />
          <AuthFact spanKey="authScreens.yourCalendar" strongKey="authScreens.calendarStatus" />
          <AuthFact spanKey="authScreens.community" strongKey="authScreens.communityStatus" />
        </div>
      </aside>

      <div className="auth-layout__card">
        <header className="auth-layout__header">
          <h1 className="auth-layout__title">{resolveCopy(titleKey)}</h1>
          <p className="auth-layout__subtitle">
            {subtitleKey ? resolveCopy(subtitleKey) : BRAND_TAGLINE}
          </p>
        </header>
        {children}
      </div>
    </div>
  );
}

function AuthFact({ spanKey, strongKey }) {
  return (
    <div className="auth-layout__fact">
      <span>{resolveCopy(spanKey)}</span>
      <strong>{resolveCopy(strongKey)}</strong>
    </div>
  );
}

export default AuthCardLayout;