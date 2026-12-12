import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import Alert from '@/components/common/Alert';
import EmptyState from '@/components/common/EmptyState';
import NavIcon from '@/components/icons/NavIcon';
import {
  fetchSystemNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  clearSystemNotificationsError,
} from '@/store/features/systemNotifications/systemNotificationsSlice';
import { formatBeirutDay, formatBeirutTime, isSameBeirutDay } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { localizeNotificationTitle } from '@/utils/helpers/notificationCopy';
import { ROUTES } from '@/app/constants/app-constants';
import {
  fetchVapidPublicKey,
  getExistingSubscription,
  getNotificationPermission,
  resolvePushStatusKey,
} from '@/utils/pwa/webPush';
import { cfxApi } from '@/utils/api/clients';
import { useAuth } from '@/hooks/useAuth';
import SkeletonList from '@/components/common/SkeletonList';

/** Tone from kind + wording: hits read as buy-green, stops as sell-red, events as warn. Shape (icon) always differs too. */
function toneFor(row) {
  const kind = String(row.kind || '').toLowerCase();
  const text = `${row.title || ''} ${row.body || ''}`.toLowerCase();
  if (kind.includes('signal') || text.includes('signal')) {
    if (/tp\d? (hit|reached)|take profit reached/.test(text)) return { tone: 'buy', icon: 'signal', label: 'tk.notif.hit' };
    if (/sl (hit|reached)|stop loss reached/.test(text)) return { tone: 'sell', icon: 'signal', label: 'tk.notif.stopped' };
    return { tone: 'accent', icon: 'signal', label: 'tk.notif.signal' };
  }
  if (kind.includes('cal') || kind.includes('event')) return { tone: 'warn', icon: 'calendar', label: 'tk.notif.event' };
  return { tone: 'neutral', icon: 'settings', label: 'tk.notif.system' };
}

function NotificationRow({ row, onOpen }) {
  const t = toneFor(row);
  return (
    <li>
      <button type="button" className={clsx('tk-notif', !row.read && 'tk-notif--unread')} onClick={() => onOpen(row)}>
        <span className={clsx('tk-notif__ico', `tk-notif__ico--${t.tone}`)} aria-hidden="true">
          <NavIcon name={t.icon} />
        </span>
        <span className="tk-notif__body">
          <span className="tk-notif__meta">
            <span className={clsx('tk-notif__kind', `tk-notif__kind--${t.tone}`)}>{resolveCopy(t.label)}</span>
            <time dateTime={row.createdAt}>
              {isSameBeirutDay(row.createdAt) ? formatBeirutTime(row.createdAt) : formatBeirutDay(row.createdAt)}
            </time>
          </span>
          <strong className="tk-notif__title">{row.title}</strong>
          {row.body ? <span className="tk-notif__text">{row.body}</span> : null}
        </span>
        {!row.read ? <span className="tk-notif__dot"><span className="sr-only">{resolveCopy('tk.notif.unread')}</span></span> : null}
      </button>
    </li>
  );
}

function NotificationsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { accessToken } = useAuth();
  const slice = useSelector((state) => state.systemNotifications);
  const [pushInactive, setPushInactive] = useState(false);

  useEffect(() => {
    dispatch(fetchSystemNotifications({}));
    return () => {
      dispatch(clearSystemNotificationsError());
    };
  }, [dispatch]);

  useEffect(() => {
    if (!accessToken) return undefined;
    let alive = true;
    const api = cfxApi(accessToken);
    (async () => {
      let vapidKey = '';
      let subscription = null;
      try {
        vapidKey = await fetchVapidPublicKey(api);
      } catch {
        vapidKey = '';
      }
      try {
        subscription = await getExistingSubscription();
      } catch {
        subscription = null;
      }
      if (!alive) return;
      const status = resolvePushStatusKey({
        permission: getNotificationPermission(),
        vapidKey,
        prefPush: true,
        subscription,
      });
      setPushInactive(status !== 'settings.pushStatus.active');
    })();
    return () => {
      alive = false;
    };
  }, [accessToken]);

  const items = useMemo(
    () =>
      (slice.items || []).map((item) => ({
        id: item.id,
        title: localizeNotificationTitle(item.title),
        body: item.body,
        createdAt: item.createdAt,
        read: Boolean(item.read),
        kind: item.kind || item.type || 'system',
        url: item.url || null,
      })),
    [slice.items]
  );

  const today = items.filter((row) => isSameBeirutDay(row.createdAt));
  const earlier = items.filter((row) => !isSameBeirutDay(row.createdAt));
  const unread = items.filter((row) => !row.read).length;

  const onOpen = (row) => {
    if (!row.read && row.id) dispatch(markNotificationRead(row.id));
    if (row.url && String(row.url).startsWith('/')) {
      navigate(row.url);
    }
  };

  const markAll = () => {
    dispatch(markAllNotificationsRead());
  };

  return (
    <div className="page tk-notifs">
      <header className="tk-notifs__head">
        <div>
          <h1 className="tk-greet__title">{resolveCopy('notifications.inboxTitle')}</h1>
          <p className="tk-muted">
            {unread ? resolveCopy('tk.notif.unreadCount', { n: unread }) : resolveCopy('tk.notif.allRead')}
          </p>
        </div>
        {unread ? (
          <button type="button" className="tk-btn tk-btn--outline tk-btn--sm" onClick={markAll}>
            {resolveCopy('notifications.markAll')}
          </button>
        ) : null}
      </header>

      {pushInactive ? (
        <p className="tk-note">
          <span className="tk-note__icon" aria-hidden="true">i</span>
          <span>
            {resolveCopy('notifications.pushBanner')}{' '}
            <Link to={ROUTES.SETTINGS}>{resolveCopy('notifications.pushBannerCta')}</Link>
          </span>
        </p>
      ) : null}

      <p className="tk-note">
        <span className="tk-note__icon" aria-hidden="true">i</span>
        {resolveCopy('tk.notif.safety')}
      </p>

      {slice.error ? <Alert variant="danger">{slice.error}</Alert> : null}

      {items.length ? (
        <div className="tk-panel tk-notifs__panel">
          {today.length ? (
            <>
              <p className="tk-eyebrow">{resolveCopy('tk.notif.today')}</p>
              <ul className="tk-notifs__list">
                {today.map((row) => <NotificationRow key={row.id} row={row} onOpen={onOpen} />)}
              </ul>
            </>
          ) : null}
          {earlier.length ? (
            <>
              <p className="tk-eyebrow tk-notifs__group">{resolveCopy('tk.notif.earlier')}</p>
              <ul className="tk-notifs__list">
                {earlier.map((row) => <NotificationRow key={row.id} row={row} onOpen={onOpen} />)}
              </ul>
            </>
          ) : null}
        </div>
      ) : slice.loading ? (
        <SkeletonList rows={5} className="tk-panel" />
      ) : (
        <div className="tk-panel">
          <EmptyState title="notifications.empty" description="notifications.emptyBody" />
        </div>
      )}
    </div>
  );
}

export default NotificationsPage;
