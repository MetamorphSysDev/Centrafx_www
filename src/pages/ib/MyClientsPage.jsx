import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { ACCOUNT_STATUS, API_ROUTES, SUSPENSION_REASON } from '@/app/constants/app-constants';
import { usePagedGet } from '@/hooks/usePagedGet';
import { useInvitations, invitationStatus } from '@/hooks/useInvitations';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import InviteClientPanel from '@/components/clients/InviteClientPanel';
import InvitationList from '@/components/clients/InvitationList';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { useApiAction } from '@/hooks/useApiAction';
import { formatBeirutDay } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function clientName(row) {
  return row.display_name || [row.first_name, row.last_name].filter(Boolean).join(' ') || row.email;
}

function ClientRow({ row, canStatus, onStatus, busy }) {
  const status = row.account_status || ACCOUNT_STATUS.ACTIVE;
  // An IB can lift only a suspension they applied themselves (§03). Missing reason fails closed.
  const canRestore = status === ACCOUNT_STATUS.SUSPENDED && row.suspension_reason === SUSPENSION_REASON.IB;
  return (
    <li className="tk-clientrow">
      <span className="tk-avatar tk-avatar--sm" aria-hidden="true">{clientName(row).slice(0, 1).toUpperCase()}</span>
      <div className="tk-clientrow__who">
        <strong>{clientName(row)}</strong>
        <span className="tk-muted tk-small">{row.email}</span>
      </div>
      <span className="tk-muted tk-small tk-clientrow__since">
        {resolveCopy('tk.clients.since', { when: formatBeirutDay(row.created_at) })}
      </span>
      <span className={clsx('tk-chip', status === ACCOUNT_STATUS.ACTIVE ? 'tk-chip--buy' : 'tk-chip--warn')}>
        {resolveCopy(`tk.clients.status.${status}`)}
      </span>
      {canStatus && status !== ACCOUNT_STATUS.SUSPENDED ? (
        <button type="button" className="tk-btn tk-btn--ghost tk-btn--sm" disabled={busy} onClick={() => onStatus(row, ACCOUNT_STATUS.SUSPENDED)}>
          {resolveCopy('clients.action.suspend')}
        </button>
      ) : null}
      {canStatus && canRestore ? (
        <button type="button" className="tk-btn tk-btn--ghost tk-btn--sm" disabled={busy} onClick={() => onStatus(row, ACCOUNT_STATUS.ACTIVE)}>
          {resolveCopy('clients.action.restore')}
        </button>
      ) : null}
    </li>
  );
}

function PartialNote({ what, loaded, total }) {
  if (loaded >= total) return null;
  return (
    <p className="tk-muted tk-small">
      {resolveCopy('tk.lists.partial', { what: resolveCopy(what), loaded, total })}
    </p>
  );
}

function MyClientsPage() {
  const { actor } = useAuth();
  const { hasPermission } = usePermission();
  const canRevoke = hasPermission(DATA_PERMISSIONS.INVITATION_REVOKE);
  const canStatus = hasPermission(DATA_PERMISSIONS.CLIENT_STATUS);
  const statusCall = useApiAction();
  const [confirmSuspend, setConfirmSuspend] = useState(null);
  const clientsState = usePagedGet(API_ROUTES.IB_CLIENTS);
  const invites = useInvitations();
  const [search, setSearch] = useState('');
  const [inviting, setInviting] = useState(() => new URLSearchParams(window.location.search).get('new') === '1');

  const clients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (clientsState.items || []).filter((row) => !q || `${clientName(row)} ${row.email}`.toLowerCase().includes(q));
  }, [clientsState.items, search]);
  const pending = invites.items.filter((row) => ['pending', 'expired'].includes(invitationStatus(row)));
  const circle = actor?.nickname ? resolveCopy('tk.clients.circleOf', { name: actor.nickname }) : null;

  const setStatus = async (row, status) => {
    try {
      await statusCall.run('patch', `${API_ROUTES.IB_CLIENTS}/${encodeURIComponent(row.user_uuid)}/status`, { account_status: status });
      clientsState.reload();
    } catch {
      /* shown in panel */
    }
  };
  const onStatus = (row, status) => (status === ACCOUNT_STATUS.SUSPENDED ? setConfirmSuspend(row) : setStatus(row, status));

  const onCreate = async (form) => {
    const res = await invites.create(form);
    return res;
  };

  return (
    <div className="page tk-clients">
      <header className="tk-clients__head">
        <div>
          <h1 className="tk-greet__title">{resolveCopy('nav.myClients')}</h1>
          <p className="tk-muted">
            {resolveCopy(clientsState.total === 1 ? 'tk.clients.countOne' : 'tk.clients.countMany', { n: clientsState.total })}
            {' · '}
            {resolveCopy(pending.length === 1 ? 'tk.clients.openOne' : 'tk.clients.openMany', { n: pending.length })}
          </p>
        </div>
        {!inviting ? (
          <button type="button" className="tk-btn tk-btn--primary" onClick={() => setInviting(true)}>
            <span aria-hidden="true">+</span> {resolveCopy('tk.clients.new')}
          </button>
        ) : null}
      </header>

      <div className={clsx('tk-clients__grid', inviting && 'tk-clients__grid--inviting')}>
        <div className="tk-clients__main">
          <section className="tk-panel">
            <div className="tk-panel__bar">
              <p className="tk-eyebrow">{resolveCopy('tk.clients.list')}</p>
              <input
                className="tk-input tk-input--search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={resolveCopy('tk.clients.search')}
                aria-label={resolveCopy('tk.clients.search')}
              />
            </div>
            {statusCall.error ? <p className="tk-alert tk-alert--danger" role="alert">{resolveCopy(statusCall.error)}</p> : null}
            {clientsState.error ? <p className="tk-alert tk-alert--danger" role="alert">{resolveCopy(clientsState.error)}</p> : null}
            {clientsState.truncated ? (
              <PartialNote what="tk.clients.list" loaded={clientsState.items.length} total={clientsState.total} />
            ) : null}
            {clients.length ? (
              <ul className="tk-rows">{clients.map((row) => <ClientRow key={row.user_uuid || row.uuid} row={row} canStatus={canStatus} onStatus={onStatus} busy={statusCall.busy} />)}</ul>
            ) : (
              <p className="tk-empty">
                {resolveCopy(clientsState.loading ? 'common.loading' : search ? 'tk.clients.noMatch' : 'tk.clients.empty')}
              </p>
            )}
          </section>

          <section className="tk-panel">
            <p className="tk-eyebrow">{resolveCopy('tk.clients.pending')}</p>
            {invites.error ? <p className="tk-alert tk-alert--danger" role="alert">{resolveCopy(invites.error)}</p> : null}
            {invites.truncated ? (
              <PartialNote what="nav.invitations" loaded={invites.items.length} total={invites.total} />
            ) : null}
            {invites.loading ? (
              <p className="tk-empty">{resolveCopy('common.loading')}</p>
            ) : (
              <InvitationList items={pending} onResend={invites.resend} onRevoke={invites.revoke} canRevoke={canRevoke} emptyKey="tk.clients.noPending" />
            )}
          </section>
        </div>

        {inviting ? <InviteClientPanel circleName={circle} onCreate={onCreate} onClose={() => setInviting(false)} /> : null}
      </div>
      <ConfirmDialog
        open={Boolean(confirmSuspend)}
        title="clients.action.suspend"
        message={resolveCopy('clients.confirm.suspend', { name: confirmSuspend ? clientName(confirmSuspend) : '' })}
        danger
        onCancel={() => setConfirmSuspend(null)}
        onConfirm={() => {
          const row = confirmSuspend;
          setConfirmSuspend(null);
          setStatus(row, ACCOUNT_STATUS.SUSPENDED);
        }}
      />
    </div>
  );
}

export default MyClientsPage;
