import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { usePermission } from '@/hooks/usePermission';
import { fetchSupportUnreadCount } from '@/store/features/support/supportSlice';
import NavIcon from '@/components/icons/NavIcon';
import { resolveCopy } from '@/utils/helpers/copy';

// Support lives in the header beside the bell. It used to float over the page's bottom corner,
// where it covered row actions, pagination, Save buttons and chat's Send. On phone, Support is in
// the More sheet and the account menu, so the header keeps its room.
function supportRouteFor(actorType) {
  if (actorType === 'admin' || actorType === 'staff') return ROUTES.ADMIN_SUPPORT || '/admin/support';
  if (actorType === 'ib') return ROUTES.IB_SUPPORT;
  return ROUTES.SUPPORT;
}

function SupportBubble() {
  const { pathname } = useLocation();
  const dispatch = useDispatch();
  const { hasPermission } = usePermission();
  const canCreate = hasPermission(DATA_PERMISSIONS.SUPPORT_TICKET_CREATE);
  const actorType = useSelector((state) => state.auth.data?.actorType);
  const unread = useSelector((state) => state.support.unreadCount) || 0;

  useEffect(() => {
    if (canCreate) dispatch(fetchSupportUnreadCount());
  }, [canCreate, dispatch]);

  if (!canCreate) return null;
  const to = supportRouteFor(actorType);
  const active = pathname.startsWith(to);

  return (
    <Link
      to={to}
      className={`notification-bell header-support${active ? ' is-active' : ''}`}
      aria-current={active ? 'page' : undefined}
      aria-label={
        unread > 0
          ? `${resolveCopy('support.bubble')}, ${resolveCopy('support.unreadBadge', { n: unread })}`
          : resolveCopy('support.bubbleLabel')
      }
      title={resolveCopy('support.bubble')}
    >
      <NavIcon name="support" />
      {unread > 0 ? <span className="notification-bell__badge">{unread}</span> : null}
    </Link>
  );
}

export default SupportBubble;
