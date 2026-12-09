import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { useInvitations, invitationStatus } from '@/hooks/useInvitations';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import InviteClientPanel from '@/components/clients/InviteClientPanel';
import InvitationList from '@/components/clients/InvitationList';
import { resolveCopy } from '@/utils/helpers/copy';

const FILTERS = ['open', 'accepted', 'closed', 'all'];

function bucket(row) {
  const status = invitationStatus(row);
  if (status === 'pending' || status === 'expired') return 'open';
  if (status === 'accepted') return 'accepted';
  return 'closed';
}

function IbInvitationsPage() {
  const { actor } = useAuth();
  const { hasPermission } = usePermission();
  const canRevoke = hasPermission(DATA_PERMISSIONS.INVITATION_REVOKE);
  const invites = useInvitations();
  const [filter, setFilter] = useState('open');
  const [inviting, setInviting] = useState(false);

  const groups = useMemo(() => {
    const out = { open: [], accepted: [], closed: [], all: invites.items };
    invites.items.forEach((row) => out[bucket(row)].push(row));
    return out;
  }, [invites.items]);

  const circle = actor?.nickname ? resolveCopy('tk.clients.circleOf', { name: actor.nickname }) : null;

  return (
    <div className="page tk-clients">
      <header className="tk-clients__head">
        <div>
          <h1 className="tk-greet__title">{resolveCopy('nav.invitations')}</h1>
          <p className="tk-muted">{resolveCopy('tk.invites.subtitle')}</p>
        </div>
        {!inviting ? (
          <button type="button" className="tk-btn tk-btn--primary" onClick={() => setInviting(true)}>
            <span aria-hidden="true">+</span> {resolveCopy('tk.clients.new')}
          </button>
        ) : null}
      </header>

      <div className={clsx('tk-clients__grid', inviting && 'tk-clients__grid--inviting')}>
        <section className="tk-panel">
          <div className="tk-seg" role="group" aria-label={resolveCopy('tk.invites.filter')}>
            {FILTERS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                className={clsx('tk-seg__item', filter === id && 'tk-seg__item--active')}
                onClick={() => setFilter(id)}
              >
                {resolveCopy(`tk.invites.filter.${id}`)}
                <span className="tk-seg__count tnum">{groups[id].length}</span>
              </button>
            ))}
          </div>
          {invites.error ? <p className="tk-alert tk-alert--danger" role="alert">{resolveCopy(invites.error)}</p> : null}
          {invites.truncated ? (
            <p className="tk-muted tk-small">
              {resolveCopy('tk.lists.partial', {
                what: resolveCopy('nav.invitations'),
                loaded: invites.items.length,
                total: invites.total,
              })}
            </p>
          ) : null}
          {invites.loading ? (
            <p className="tk-empty">{resolveCopy('common.loading')}</p>
          ) : (
            <InvitationList items={groups[filter]} onResend={invites.resend} onRevoke={invites.revoke} canRevoke={canRevoke} emptyKey={`tk.invites.none.${filter}`} />
          )}
        </section>
        {inviting ? <InviteClientPanel circleName={circle} onCreate={invites.create} onClose={() => setInviting(false)} /> : null}
      </div>
    </div>
  );
}

export default IbInvitationsPage;
