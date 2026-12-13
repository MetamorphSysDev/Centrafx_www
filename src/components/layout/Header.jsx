import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import NotificationBell from '@/components/layout/NotificationBell';
import SupportBubble from '@/components/layout/SupportBubble';
import BrandMark from '@/components/brand/BrandMark';
import AccountMenu from '@/components/layout/AccountMenu';
import LanguageToggle from '@/components/common/LanguageToggle';
import { useVisibleNavGroups } from '@/hooks/useNavGroups';
import { ROUTES } from '@/app/constants/app-constants';
import { findActiveNavItem } from '@/utils/nav/findActiveNavItem';
import { formatBeirutTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { OPEN_COMMAND_EVENT } from '@/components/command/CommandBar';
import QuoteTicker from '@/components/market/QuoteTicker';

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

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

function Header({ onToggleSidebar }) {
  const { pathname } = useLocation();
  const groups = useVisibleNavGroups();
  const active = findActiveNavItem(groups, pathname);
  const titleKey = active?.labelKey ?? ROUTE_TITLES[pathname] ?? null;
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

      <div className="app-header__ticker">
        <QuoteTicker />
      </div>

      <p className="app-header__clock">
        <span className="app-header__clock-time">{beirutTime}</span>
        <span className="app-header__clock-zone">{resolveCopy('common.beirut')}</span>
      </p>

      <div className="app-header__actions header-actions-cluster">
        <button
          type="button"
          className="app-header__search"
          onClick={() => window.dispatchEvent(new Event(OPEN_COMMAND_EVENT))}
          aria-label={resolveCopy('command.trigger')}
          aria-keyshortcuts="Control+K Meta+K"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path d="m14 14 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <span className="app-header__search-label">{resolveCopy('command.trigger')}</span>
          <kbd className="app-header__search-kbd">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
        <LanguageToggle />
        <SupportBubble />
        <NotificationBell />
        <AccountMenu />
      </div>
    </header>
  );
}

export default Header;
