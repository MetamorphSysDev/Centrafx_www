import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { usePermission } from '@/hooks/usePermission';
import { fetchSupportUnreadCount } from '@/store/features/support/supportSlice';
import { resolveCopy } from '@/utils/helpers/copy';

function SupportBubble() {
  const { pathname } = useLocation();
  const dispatch = useDispatch();
  const { hasPermission } = usePermission();
  const canCreate = hasPermission(DATA_PERMISSIONS.SUPPORT_TICKET_CREATE);
  const unread = useSelector((state) => state.support.unreadCount) || 0;

  useEffect(() => {
    if (canCreate) dispatch(fetchSupportUnreadCount());
  }, [canCreate, dispatch]);

  if (!canCreate) return null;
  if (pathname.startsWith(ROUTES.SUPPORT) || pathname.startsWith('/admin/support')) return null;

  return (
    <div className="support-bubble">
      <Link
        to={ROUTES.SUPPORT}
        className="support-bubble__trigger"
        aria-label={
          unread > 0
            ? resolveCopy('support.unreadBadge', { n: unread })
            : resolveCopy('support.bubbleLabel')
        }
      >
        {resolveCopy('support.bubble')}
        {unread > 0 ? <span className="support-bubble__badge">{unread}</span> : null}
      </Link>
    </div>
  );
}

export default SupportBubble;
