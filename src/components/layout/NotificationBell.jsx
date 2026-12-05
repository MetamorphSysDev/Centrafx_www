import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ROUTES } from '@/app/constants/app-constants';
import NavIcon from '@/components/icons/NavIcon';

function NotificationBell() {
  const unread = useSelector((state) => state.systemNotifications.unreadCount) || 0;

  return (
    <Link to={ROUTES.NOTIFICATIONS} className="notification-bell" aria-label="Notifications">
      <NavIcon name="bell" />
      {unread > 0 ? <span className="notification-bell__badge">{unread}</span> : null}
    </Link>
  );
}

export default NotificationBell;