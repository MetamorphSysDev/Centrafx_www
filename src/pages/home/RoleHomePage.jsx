import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { fetchCalendar } from '@/store/features/calendar/calendarSlice';
import TodayTimeline from '@/components/today/TodayTimeline';
import NavIcon from '@/components/icons/NavIcon';
import StatusBadge from '@/components/common/StatusBadge';
import { OPEN_COMMAND_EVENT } from '@/components/command/CommandBar';
import { cfxApi } from '@/utils/api/clients';
import { ArenaHomeCard } from '@/pages/games/arena/ArenaBanner';
import { API_ROUTES, ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { resolveCopy } from '@/utils/helpers/copy';
import { actorFirstName } from '@/utils/helpers/actorName';
import {
  beirutMinutesOfDay,
  formatBeirutDay,
  formatBeirutTime,
  formatRelativeTime,
  startOfBeirutDayIso,
} from '@/utils/helpers/date';

function greetingKey() {
  const minutes = beirutMinutesOfDay() ?? 720;
  if (minutes < 5 * 60) return 'tk.home.evening';
  if (minutes < 12 * 60) return 'tk.home.morning';
  if (minutes < 18 * 60) return 'tk.home.afternoon';
  return 'tk.home.evening';
}

const bodyOf = (result) => (result?.status === 'fulfilled' && result.value ? result.value.data : null);
const totalOf = (result) => {
  const body = bodyOf(result);
  return typeof body?.total === 'number' ? body.total : null;
};
const rowsOf = (result) => {
  const data = bodyOf(result)?.data;
  return Array.isArray(data) ? data : [];
};
const personName = (row) =>
  row.display_name || [row.first_name, row.last_name].filter(Boolean).join(' ') || row.email || '—';

/**
 * The first screen for the people who run the desk. Admin and staff land on "Operations",
 * IBs on "My desk": what is waiting on them, the newest people, and today's session.
 * Every number is a door to the list behind it.
 */
function useHomeData(isStaff, can) {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    let alive = true;
    const api = cfxApi(token);
    const get = (allowed, url, params) => (allowed ? api.get(url, { params }) : Promise.resolve(null));
    const canClients = can(DATA_PERMISSIONS.CLIENT_LIST);
    const canInvites = isStaff ? can(DATA_PERMISSIONS.INVITATION_LIST) : can(DATA_PERMISSIONS.INVITATION_CREATE);
    const canInbox = isStaff ? can(DATA_PERMISSIONS.SUPPORT_INBOX) : true;
    Promise.allSettled([
      get(canInbox, API_ROUTES.SUPPORT, { status: isStaff ? 'needs_reply' : 'active', page: 1, pageSize: 5 }),
      get(canClients, API_ROUTES.ADMIN_CLIENTS, { page: 1, pageSize: 6 }),
      get(canClients, API_ROUTES.ADMIN_CLIENTS, { page: 1, pageSize: 1, account_status: 'pending_verification' }),
      get(canClients && isStaff, API_ROUTES.ADMIN_CLIENTS, { page: 1, pageSize: 1, unassigned: 'true' }),
      get(canInvites, API_ROUTES.ADMIN_INVITATIONS, { page: 1, pageSize: 1, status: 'pending' }),
    ]).then(([tickets, clients, unverified, unassigned, invites]) => {
      if (!alive) return;
      const ticketBody = bodyOf(tickets);
      setState({
        loading: false,
        tickets: rowsOf(tickets),
        facets: ticketBody?.facets || null,
        ticketTotal: totalOf(tickets),
        clients: rowsOf(clients),
        clientTotal: totalOf(clients),
        unverified: totalOf(unverified),
        unassigned: totalOf(unassigned),
        invites: totalOf(invites),
      });
    });
    return () => {
      alive = false;
    };
  }, [token, isStaff]); // eslint-disable-line react-hooks/exhaustive-deps

  return state;
}

function Stat({ to, value, labelKey, hintKey, tone, loading }) {
  const empty = value == null;
  return (
    <Link to={to} className={clsx('ops-stat', tone && `ops-stat--${tone}`, !value && !loading && 'ops-stat--calm')}>
      <span className="ops-stat__value">{loading ? <span className="ops-stat__skeleton" /> : empty ? '—' : value}</span>
      <span className="ops-stat__label">{resolveCopy(labelKey)}</span>
      {hintKey ? <span className="ops-stat__hint">{resolveCopy(hintKey)}</span> : null}
    </Link>
  );
}

function RoleHomePage() {
  const dispatch = useDispatch();
  const { actor, actorType, isAdmin } = useAuth();
  const { hasPermission } = usePermission();
  const isStaff = isAdmin || actorType === 'admin' || actorType === 'staff';
  const data = useHomeData(isStaff, hasPermission);
  const calendarItems = useSelector((state) => state.calendar.items);

  useEffect(() => {
    dispatch(fetchCalendar({ from: startOfBeirutDayIso(), pageSize: 100, page: 1 }));
  }, [dispatch]);

  const name = actorFirstName(actor) || '';
  const supportBase = isStaff ? ROUTES.ADMIN_SUPPORT : ROUTES.IB_SUPPORT;
  const clientsPath = isStaff ? ROUTES.ADMIN_CLIENTS : ROUTES.IB_MY_CLIENTS;
  const needsReply = data.facets?.needs_reply ?? null;
  const openRequests = data.facets?.active ?? data.ticketTotal;

  const waiting = isStaff ? needsReply || 0 : 0;
  const summary = isStaff
    ? waiting
      ? resolveCopy('ops.summary', { n: waiting })
      : resolveCopy('ops.clear')
    : resolveCopy('desk.summary', { n: data.clientTotal ?? 0 });

  const actions = (isStaff
    ? [
        hasPermission(DATA_PERMISSIONS.INVITATION_LIST) && { to: ROUTES.ADMIN_INVITATIONS, icon: 'mail', key: 'command.inviteSomeone' },
        hasPermission(DATA_PERMISSIONS.ANNOUNCEMENT_CREATE) && { to: ROUTES.ADMIN_ANNOUNCEMENTS, icon: 'megaphone', key: 'ops.action.announce' },
        hasPermission(DATA_PERMISSIONS.NOTIFICATION_CREATE) && { to: ROUTES.ADMIN_SYSTEM_NOTIFICATIONS, icon: 'bell', key: 'ops.action.notify' },
        { to: ROUTES.MAIN, icon: 'home', key: 'ops.action.clientView' },
      ]
    : [
        hasPermission(DATA_PERMISSIONS.SIGNAL_CREATE) && { to: ROUTES.IB_SIGNALS_DESK, icon: 'signal', key: 'command.newSignal', primary: true },
        hasPermission(DATA_PERMISSIONS.INVITATION_CREATE) && { to: ROUTES.IB_INVITATIONS, icon: 'mail', key: 'command.inviteClient' },
        hasPermission(DATA_PERMISSIONS.ANNOUNCEMENT_CREATE) && { to: ROUTES.IB_ANNOUNCEMENTS, icon: 'megaphone', key: 'ops.action.announce' },
        { to: ROUTES.IB_COMMUNITY, icon: 'chat', key: 'nav.ibChat' },
      ]
  ).filter(Boolean);

  return (
    <div className="page tk-home ops-home">
      <header className="tk-home__head">
        <div className="tk-greet">
          <p className="tk-greet__date">
            {resolveCopy(isStaff ? 'ops.eyebrow' : 'desk.eyebrow')} · {formatBeirutDay(new Date())} · {formatBeirutTime(new Date())}{' '}
            {resolveCopy('common.beirut')}
          </p>
          <h1 className="tk-greet__title">
            {(() => {
              const [before, after = ''] = resolveCopy(greetingKey(), { name: '\u0000' }).split('\u0000');
              return (
                <>
                  {before}
                  <span className="au-accent-word">{name}</span>
                  {after}
                </>
              );
            })()}
          </h1>
          <p className="tk-greet__sub">{data.loading ? ' ' : summary}</p>
        </div>
        <button type="button" className="ops-jump" onClick={() => window.dispatchEvent(new Event(OPEN_COMMAND_EVENT))}>
          <NavIcon name="arrow" />
          <span>{resolveCopy(isStaff ? 'command.placeholderStaff' : 'command.placeholderIb')}</span>
          <kbd>⌘K</kbd>
        </button>
      </header>

      <section className="ops-stats" aria-label={resolveCopy('ops.statsLabel')}>
        {isStaff ? (
          <>
            <Stat to={`${ROUTES.ADMIN_SUPPORT}?status=needs_reply`} value={needsReply} labelKey="ops.stat.needsReply" hintKey="ops.stat.needsReplyHint" tone={needsReply ? 'urgent' : null} loading={data.loading} />
            <Stat to={ROUTES.ADMIN_INVITATIONS} value={data.invites} labelKey="ops.stat.invites" hintKey="ops.stat.invitesHint" loading={data.loading} />
            <Stat to={ROUTES.ADMIN_CLIENTS} value={data.unassigned} labelKey="ops.stat.unassigned" hintKey="ops.stat.unassignedHint" tone={data.unassigned ? 'warn' : null} loading={data.loading} />
            <Stat to={ROUTES.ADMIN_CLIENTS} value={data.unverified} labelKey="ops.stat.unverified" hintKey="ops.stat.unverifiedHint" loading={data.loading} />
          </>
        ) : (
          <>
            <Stat to={ROUTES.IB_MY_CLIENTS} value={data.clientTotal} labelKey="desk.stat.clients" hintKey="desk.stat.clientsHint" loading={data.loading} />
            <Stat to={ROUTES.IB_MY_CLIENTS} value={data.unverified} labelKey="ops.stat.unverified" hintKey="ops.stat.unverifiedHint" loading={data.loading} />
            <Stat to={ROUTES.IB_INVITATIONS} value={data.invites} labelKey="ops.stat.invites" hintKey="ops.stat.invitesHint" loading={data.loading} />
            <Stat to={ROUTES.IB_SUPPORT} value={openRequests} labelKey="desk.stat.requests" hintKey="desk.stat.requestsHint" loading={data.loading} />
          </>
        )}
      </section>

      <div className="tk-home__grid">
        <div className="tk-home__main">
          <section className="tk-panel ops-list">
            <header className="ops-list__head">
              <h2>{resolveCopy(isStaff ? 'ops.waiting.title' : 'desk.requests.title')}</h2>
              <Link to={isStaff ? `${supportBase}?status=needs_reply` : supportBase} className="ops-list__all">
                {resolveCopy('ops.seeAll')}
              </Link>
            </header>
            {data.loading ? (
              <ul className="ops-list__rows">{[0, 1, 2].map((i) => <li key={i} className="ops-row ops-row--skeleton" />)}</ul>
            ) : data.tickets.length ? (
              <ul className="ops-list__rows">
                {data.tickets.map((t) => (
                  <li key={t.uuid}>
                    <Link to={`${supportBase}/${t.uuid}`} className="ops-row">
                      <span className={clsx('ops-row__dot', t.last_from_requester && 'ops-row__dot--live')} aria-hidden="true" />
                      <span className="ops-row__main">
                        <span className="ops-row__title" dir="auto">{t.subject || resolveCopy('support.untitled')}</span>
                        <span className="ops-row__sub" dir="auto">
                          {isStaff && t.requester_name ? `${t.requester_name} · ` : ''}
                          {t.last_message_preview || ''}
                        </span>
                      </span>
                      <span className="ops-row__meta">{formatRelativeTime(t.last_message_at || t.updated_at || t.created_at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ops-list__empty">
                <span className="ops-list__empty-mark" aria-hidden="true">✓</span>
                {resolveCopy(isStaff ? 'ops.waiting.empty' : 'desk.requests.empty')}
              </p>
            )}
          </section>

          <section className="tk-panel ops-list">
            <header className="ops-list__head">
              <h2>{resolveCopy('ops.newClients.title')}</h2>
              <Link to={clientsPath} className="ops-list__all">{resolveCopy('ops.seeAll')}</Link>
            </header>
            {data.loading ? (
              <ul className="ops-list__rows">{[0, 1, 2].map((i) => <li key={i} className="ops-row ops-row--skeleton" />)}</ul>
            ) : data.clients.length ? (
              <ul className="ops-list__rows">
                {data.clients.map((c) => (
                  <li key={c.uuid}>
                    <Link to={`${clientsPath}?q=${encodeURIComponent(c.email || personName(c))}`} className="ops-row">
                      <span className="ops-row__avatar" aria-hidden="true">{personName(c).slice(0, 1).toUpperCase()}</span>
                      <span className="ops-row__main">
                        <span className="ops-row__title" dir="auto">{personName(c)}</span>
                        <span className="ops-row__sub" dir="auto">
                          {[c.email, isStaff ? c.ib_nickname || resolveCopy('ops.noIb') : null].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <span className="ops-row__meta">
                        <StatusBadge status={c.account_status} />
                        <span>{formatRelativeTime(c.created_at)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ops-list__empty">{resolveCopy('ops.newClients.empty')}</p>
            )}
          </section>
        </div>

        <aside className="tk-home__side">
          {isStaff ? null : <ArenaHomeCard audience="ib" />}
          <section className="tk-panel ops-actions">
            <h2 className="ops-actions__title">{resolveCopy('ops.actions')}</h2>
            {actions.map((a) => (
              <Link key={a.key} to={a.to} className={clsx('ops-action', a.primary && 'ops-action--primary')}>
                <NavIcon name={a.icon} />
                <span>{resolveCopy(a.key)}</span>
              </Link>
            ))}
          </section>
          <div className="tk-panel tk-home__today">
            <TodayTimeline events={calendarItems || []} updates={[]} updatesSignal={null} announcements={[]} />
          </div>
        </aside>
      </div>
    </div>
  );
}

export default RoleHomePage;
