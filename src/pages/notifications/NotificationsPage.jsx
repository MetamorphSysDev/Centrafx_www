import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Alert from '@/components/common/Alert';
import NavIcon from '@/components/icons/NavIcon';
import {
  fetchSystemNotifications,
  markNotificationRead,
  clearSystemNotificationsError,
} from '@/store/features/systemNotifications/systemNotificationsSlice';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function iconFor(kind) {
  const value = String(kind || '').toLowerCase();
  if (value.includes('signal')) return { className: 'notif-ico--signal', name: 'signal' };
  if (value.includes('cal') || value.includes('event')) return { className: 'notif-ico--cal', name: 'calendar' };
  return { className: '', name: 'settings' };
}

function NotificationsPage() {
  const dispatch = useDispatch();
  const slice = useSelector((state) => state.systemNotifications);

  useEffect(() => {
    dispatch(fetchSystemNotifications({}));
    return () => {
      dispatch(clearSystemNotificationsError());
    };
  }, [dispatch]);

  const items = useMemo(
    () =>
      (slice.items || []).map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        createdAt: item.createdAt,
        read: Boolean(item.read),
        kind: item.kind || item.type || 'system',
      })),
    [slice.items]
  );

  const onRowClick = (row) => {
    if (!row.read && row.id) {
      dispatch(markNotificationRead(row.id));
    }
  };

  const markAll = () => {
    items.forEach((row) => {
      if (!row.read) dispatch(markNotificationRead(row.id));
    });
  };

  return (
    <div className="page page--notifications">
      <div className="page-head">
        <div>
          <h3>{resolveCopy('notifications.inboxTitle') || 'Notifications'}</h3>
          <p>Signals, calendar, and desk alerts.</p>
        </div>
        <button className="btn--ghost btn--sm" type="button" onClick={markAll} disabled={!items.some((i) => !i.read)}>
          Mark all read
        </button>
      </div>

      {slice.error ? <Alert variant="danger">{slice.error}</Alert> : null}

      <div className="notif-feed">
        {items.map((row) => {
          const ico = iconFor(row.kind);
          return (
            <article
              key={row.id}
              className={`notif-row${row.read ? '' : ' is-unread'}`}
              onClick={() => onRowClick(row)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onRowClick(row);
              }}
              role="button"
              tabIndex={0}
            >
              <div className={`notif-ico ${ico.className}`.trim()}>
                <NavIcon name={ico.name} />
              </div>
              <div>
                <strong>{row.title}</strong>
                <p className="muted">{row.body}</p>
              </div>
              <span className="mono tiny">{formatRelativeTime(row.createdAt)}</span>
            </article>
          );
        })}
        {!items.length ? (
          <p className="muted">
            {slice.loading ? resolveCopy('common.loading') : resolveCopy('notifications.empty')}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default NotificationsPage;
