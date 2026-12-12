import { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { Link, Outlet, useLocation } from 'react-router-dom';
import BrandMark from '@/components/brand/BrandMark';
import { ROUTES } from '@/app/constants/app-constants';
import { useDispatch, useSelector } from 'react-redux';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileBottomNav from './MobileBottomNav';
import OfflineBanner from './OfflineBanner';
import CommandBar from '@/components/command/CommandBar';
import QuoteTicker from '@/components/market/QuoteTicker';
import PageErrorBoundary from '@/components/common/PageErrorBoundary';
import Toast from '@/components/common/Toast';
import { clearNotification } from '@/store/features/notificationsSlice';
import { SIDEBAR_COLLAPSE_KEY } from '@/app/constants/ui-constants';
import { resolveCopy } from '@/utils/helpers/copy';

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // The labelled sidebar is the default; localStorage '1' means the user collapsed it to the dock.
  const [expanded, setExpanded] = useState(() => localStorage.getItem(SIDEBAR_COLLAPSE_KEY) !== '1');
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const notification = useSelector((state) => state.notifications);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const closeSidebar = () => setSidebarOpen(false);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? '0' : '1');
      return next;
    });
  };

  const handleDismissToast = useCallback(() => {
    dispatch(clearNotification());
  }, [dispatch]);

  return (
    <div className={clsx('app-layout', expanded && 'app-layout--expanded')}>
      <a className="skip-link" href="#main-content">
        {resolveCopy('common.skipToContent')}
      </a>
      {/* The brand holds the top-left corner on desktop and never moves when the menu opens or collapses. */}
      <Link to={ROUTES.HOME} className="app-brand" aria-label="tikker.trade">
        <BrandMark className="app-brand__mark" />
      </Link>
      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        expanded={expanded}
        onToggleExpanded={toggleExpanded}
      />

      <div key={pathname} className="route-progress" aria-hidden="true" />
      <CommandBar onToggleSidebar={toggleExpanded} />

      <div className="main-content">
        <Header onToggleSidebar={toggleSidebar} />
        <div className="ticker-strip">
          <QuoteTicker variant="strip" />
        </div>
        <main id="main-content" tabIndex={-1} className="main-content__inner">
          <OfflineBanner />
          <PageErrorBoundary resetKey={pathname}>
            <Outlet />
          </PageErrorBoundary>
        </main>
        <MobileBottomNav />
      </div>

      {notification.isVisible ? (
        <Toast
          message={notification.message}
          type={notification.type}
          onDismiss={handleDismissToast}
        />
      ) : null}
    </div>
  );
}

export default AppLayout;