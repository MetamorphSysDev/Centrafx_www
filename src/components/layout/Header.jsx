import { useLocation } from 'react-router-dom';
import NotificationBell from '@/components/layout/NotificationBell';
import AccountMenu from '@/components/layout/AccountMenu';
import { useTheme } from '@/hooks/useTheme';
import { resolveCopy } from '@/utils/helpers/copy';
import { APP_NAME } from '@/app/constants/app-constants';
import logo from '@/assets/logo/centrafx-logo.jpg';

function Header({ onToggleSidebar }) {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="app-header">
      <HeaderLeft onToggleSidebar={onToggleSidebar} />

      <div className="app-header__trail">
        <span className="app-header__crumb">{location.pathname}</span>
      </div>

      <div className="app-header__actions header-actions-cluster">
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          title={theme === 'light' ? 'Dark' : 'Light'}
        >
          {theme === 'light' ? '☾' : '☀'}
        </button>
        <NotificationBell />
        <AccountMenu />
      </div>
    </header>
  );
}

function HeaderLeft({ onToggleSidebar }) {
  return (
    <div className="app-header__brand">
      <button type="button" className="app-header__menu" onClick={onToggleSidebar} aria-label="Menu">
        ☰
      </button>
      <img src={logo} alt={APP_NAME} className="app-header__logo" />
      <span className="app-header__title">{resolveCopy('brand.name')}</span>
    </div>
  );
}

export default Header;
