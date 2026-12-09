import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchUnreadNotificationCount } from '@/store/features/systemNotifications/systemNotificationsSlice';
import { ROUTES } from '@/app/constants/app-constants';
import NavIcon from '@/components/icons/NavIcon';
import { resolveCopy } from '@/utils/helpers/copy';

function NotificationBell() {
  const dispatch = useDispatch();
  const unread = useSelector((state) => state.systemNotifications.unreadCount) || 0;

  useEffect(() => {
    dispatch(fetchUnreadNotificationCount());
  }, [dispatch]);

  return (
    <Link to={ROUTES.NOTIFICATIONS} className="notification-bell" aria-label={unread > 0 ? resolveCopy('notifications.bellUnread', { n: unread }) : resolveCopy('nav.notifications')}>
      <NavIcon name="bell" />
      {unread > 0 ? <span className="notification-bell__badge">{unread}</span> : null}
    </Link>
  );
}

export default NotificationBell;