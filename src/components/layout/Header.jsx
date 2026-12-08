import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import NotificationBell from '@/components/layout/NotificationBell';
import BrandMark from '@/components/brand/BrandMark';
import AccountMenu from '@/components/layout/AccountMenu';
import LanguageToggle from '@/components/common/LanguageToggle';
import { useTheme } from '@/hooks/useTheme';
import { useVisibleNavGroups } from '@/hooks/useNavGroups';
import { ROUTES } from '@/app/constants/app-constants';
import { findActiveNavItem } from '@/utils/nav/findActiveNavItem';
import { formatBeirutTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

/** Titles for routes reachable outside the sidebar (account menu, More sheet, role-hidden items). */
const ROUTE_TITLES = {
  [ROUTES.SETTINGS]: 'nav.settings',
  [ROUTES.NOTIFICATIONS]: 'nav.notifications',
  [ROUTES.SUPPORT]: 'nav.support',
  [ROUTES.COMMUNITY]: 'nav.chat',
};

function useBeirutClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  return formatBeirutTime(now);
}

function Header({ onToggleSidebar }) {
  const { pathname } = useLocation();
  const groups = useVisibleNavGroups();
  const { theme, toggleTheme } = useTheme();
  const active = findActiveNavItem(groups, pathname);
  const titleKey = active?.labelKey ?? ROUTE_TITLES[pathname] ?? null;
  const isLight = theme === 'light';
  const beirutTime = useBeirutClock();

  return (
    <header className="app-header">
      <div className="app-header__lead">
        <button
          type="button"
          className="app-header__menu"
          onClick={onToggleSidebar}
          aria-label={resolveCopy('common.openMenu')}
        >
          <span className="app-header__menu-bars" aria-hidden="true" />
        </button>
        <BrandMark className="app-header__brand" />
        {titleKey ? (
          <>
            <span className="app-header__sep" aria-hidden="true" />
            <p className="app-header__title">{resolveCopy(titleKey)}</p>
          </>
        ) : null}
      </div>

      <p className="app-header__live" title={resolveCopy('tk.live.hint')}>
        <span className="app-header__live-glyph" aria-hidden="true" />
        {resolveCopy('tk.live.chip')}
      </p>

      <p className="app-header__clock">
        <span className="app-header__clock-time">{beirutTime}</span>
        <span className="app-header__clock-zone">{resolveCopy('common.beirut')}</span>
      </p>

      <div className="app-header__actions header-actions-cluster">
        <LanguageToggle />
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={resolveCopy(isLight ? 'theme.toDark' : 'theme.toLight')}
          title={resolveCopy(isLight ? 'theme.dark' : 'theme.light')}
        >
          <span aria-hidden="true">{isLight ? '☾' : '☀'}</span>
        </button>
        <NotificationBell />
        <AccountMenu />
      </div>
    </header>
  );
}

export default Header;
