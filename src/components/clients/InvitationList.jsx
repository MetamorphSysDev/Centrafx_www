import { useState } from 'react';
import clsx from 'clsx';
import CopyField from '@/components/clients/CopyField';
import { invitationStatus } from '@/hooks/useInvitations';
import { formatBeirutDay } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const TONE = { pending: 'accent', accepted: 'buy', expired: 'warn', revoked: 'neutral' };

function displayName(row) {
  return [row.first_name, row.last_name].filter(Boolean).join(' ') || row.email;
}

/** Invitation rows with status and the two safe actions: new link (resend) and revoke (confirmed inline). */
function InvitationList({ items, onResend, onRevoke, canRevoke = true, emptyKey = 'tk.invites.empty' }) {
  const [busy, setBusy] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [links, setLinks] = useState({});
  const [errors, setErrors] = useState({});

  if (!items.length) return <p className="tk-empty">{resolveCopy(emptyKey)}</p>;

  const act = async (row, kind) => {
    setBusy(`${kind}:${row.uuid}`);
    setErrors((e) => ({ ...e, [row.uuid]: null }));
    const res = kind === 'resend' ? await onResend(row.uuid) : await onRevoke(row.uuid);
    setBusy(null);
    setConfirming(null);
    if (!res.ok) setErrors((e) => ({ ...e, [row.uuid]: res.error || resolveCopy('tk.invite.err.generic') }));
    else if (kind === 'resend') setLinks((l) => ({ ...l, [row.uuid]: res.data }));
  };

  return (
    <ul className="tk-rows tk-invlist">
      {items.map((row) => {
        const status = invitationStatus(row);
        const open = status === 'pending' || status === 'expired';
        const link = links[row.uuid];
        return (
          <li key={row.uuid} className="tk-invrow">
            <div className="tk-invrow__main">
              <span className="tk-avatar tk-avatar--sm" aria-hidden="true">{displayName(row).slice(0, 1).toUpperCase()}</span>
              <div className="tk-invrow__who">
                <strong>{displayName(row)}</strong>
                {displayName(row) !== row.email ? <span className="tk-muted tk-small">{row.email}</span> : null}
              </div>
              <span className={clsx('tk-chip', `tk-chip--${TONE[status] || 'neutral'}`)}>{resolveCopy(`tk.invites.status.${status}`)}</span>
            </div>
            <p className="tk-muted tk-small tk-invrow__meta">
              {status === 'accepted' && row.accepted_at
                ? resolveCopy('tk.invites.joined', { when: formatBeirutDay(row.accepted_at) })
                : status === 'pending'
                  ? resolveCopy('tk.invites.expiresOn', { when: formatBeirutDay(row.expires_at) })
                  : resolveCopy('tk.invites.sentOn', { when: formatBeirutDay(row.created_at) })}
            </p>
            {open ? (
              <div className="tk-invrow__actions">
                {confirming === row.uuid ? (
                  <>
                    <span className="tk-small">{resolveCopy('tk.invites.confirmRevoke')}</span>
                    <button type="button" className="tk-btn tk-btn--danger tk-btn--sm" disabled={!!busy} onClick={() => act(row, 'revoke')}>
                      {resolveCopy('tk.invites.revokeYes')}
                    </button>
                    <button type="button" className="tk-btn tk-btn--outline tk-btn--sm" onClick={() => setConfirming(null)}>
                      {resolveCopy('common.cancel')}
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" className="tk-btn tk-btn--outline tk-btn--sm" disabled={!!busy} onClick={() => act(row, 'resend')}>
                      {resolveCopy(busy === `resend:${row.uuid}` ? 'tk.invite.sending' : 'tk.invites.resend')}
                    </button>
                    {status === 'pending' && canRevoke ? (
                      <button type="button" className="tk-btn tk-btn--ghost tk-btn--sm" disabled={!!busy} onClick={() => setConfirming(row.uuid)}>
                        {resolveCopy('tk.invites.revoke')}
                      </button>
                    ) : null}
                  </>
                )}
              </div>
            ) : null}
            {link?.register_url ? (
              <div className="tk-invrow__link">
                <CopyField label={resolveCopy('tk.invites.newLink')} value={link.register_url} />
              </div>
            ) : null}
            {errors[row.uuid] ? <p className="tk-alert tk-alert--danger" role="alert">{resolveCopy(errors[row.uuid])}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}

export default InvitationList;
