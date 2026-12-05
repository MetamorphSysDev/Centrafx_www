import { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Sidebar from './Sidebar';
import Header from './Header';
import SupportBubble from './SupportBubble';
import MobileBottomNav from './MobileBottomNav';
import Toast from '@/components/common/Toast';
import { clearNotification } from '@/store/features/notificationsSlice';
import { SIDEBAR_COLLAPSE_KEY } from '@/app/constants/ui-constants';
import { resolveCopy } from '@/utils/helpers/copy';

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === '1');
  const [supportOpen, setSupportOpen] = useState(false);
  const dispatch = useDispatch();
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

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? '1' : '0');
      return next;
    });
  };

  const handleDismissToast = useCallback(() => {
    dispatch(clearNotification());
  }, [dispatch]);

  return (
    <div className={clsx('app-layout', collapsed && 'app-layout--collapsed')}>
      <a className="skip-link" href="#main-content">
        {resolveCopy('common.skipToContent')}
      </a>
      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
      />

      <div className="main-content">
        <Header
          onToggleSidebar={toggleSidebar}
          onToggleSupport={() => setSupportOpen((open) => !open)}
        />
        <main id="main-content" tabIndex={-1} className="main-content__inner">
          <Outlet />
        </main>
        <MobileBottomNav />
      </div>

      <SupportBubble open={supportOpen} onOpenChange={setSupportOpen} />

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