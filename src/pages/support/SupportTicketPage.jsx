import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearActiveTicket,
  fetchSupportTicket,
  patchSupportTicketStatus,
  postSupportMessage,
} from '@/store/features/support/supportSlice';
import { triggerErrorNotification, triggerSuccessNotification } from '@/store/features/notificationsSlice';
import Button from '@/components/common/Button';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { ROUTES } from '@/app/constants/app-constants';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function SupportTicketPage({ staffMode = false }) {
  const { uuid } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { actor } = useAuth();
  const { hasPermission } = usePermission();
  const isStaff = staffMode || hasPermission(DATA_PERMISSIONS.SUPPORT_INBOX);
  const { activeTicket, messages, ticketLoading, error } = useSelector((state) => state.support);
  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!uuid) return undefined;
    dispatch(fetchSupportTicket(uuid));
    return () => {
      dispatch(clearActiveTicket());
    };
  }, [dispatch, uuid]);

  const backTo = isStaff ? ROUTES.ADMIN_SUPPORT : ROUTES.SUPPORT;

  const onSend = async (event) => {
    event.preventDefault();
    if (!body.trim() || !uuid) return;
    setSending(true);
    const result = await dispatch(
      postSupportMessage({ ticketUuid: uuid, body: body.trim(), isInternal: isStaff && isInternal })
    );
    setSending(false);
    if (postSupportMessage.fulfilled.match(result)) {
      setBody('');
      setIsInternal(false);
      dispatch(fetchSupportTicket(uuid));
    } else {
      dispatch(triggerErrorNotification(result.payload?.message || 'common.tryAgain'));
    }
  };

  const setStatus = async (status) => {
    const result = await dispatch(patchSupportTicketStatus({ ticketUuid: uuid, status }));
    if (patchSupportTicketStatus.fulfilled.match(result)) {
      dispatch(triggerSuccessNotification('support.resolved'));
      dispatch(fetchSupportTicket(uuid));
    } else {
      dispatch(triggerErrorNotification(result.payload?.message || 'common.tryAgain'));
    }
  };

  const status = String(activeTicket?.status || '').toLowerCase();

  return (
    <div className="page page--support">
      <div className="page-head">
        <div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(backTo)}>
            ← {resolveCopy('common.back')}
          </button>
          <h1 className="display display--page">{resolveCopy('support.threadTitle')}</h1>
          <p>{activeTicket?.subject || resolveCopy('support.untitled')}</p>
        </div>
        {isStaff ? (
          <div className="directory-actions-inline">
            {status !== 'in_progress' && status !== 'resolved' && status !== 'closed' ? (
              <Button type="button" variant="secondary" size="sm" onClick={() => setStatus('in_progress')}>
                {resolveCopy('support.markInProgress')}
              </Button>
            ) : null}
            {status !== 'resolved' && status !== 'closed' ? (
              <Button type="button" variant="primary" size="sm" onClick={() => setStatus('resolved')}>
                {resolveCopy('support.markResolved')}
              </Button>
            ) : (
              <Button type="button" variant="secondary" size="sm" onClick={() => setStatus('open')}>
                {resolveCopy('support.reopen')}
              </Button>
            )}
          </div>
        ) : null}
      </div>

      {error ? <p className="muted">{error}</p> : null}
      {ticketLoading && !activeTicket ? <p className="muted">{resolveCopy('common.loading')}</p> : null}

      <section className="plane support-thread" aria-label={resolveCopy('support.threadTitle')}>
        <div className="support-thread__meta tiny">
          <span className="badge badge--warn">{activeTicket?.status || '—'}</span>
          {' · '}
          {formatRelativeTime(activeTicket?.updated_at || activeTicket?.updatedAt)}
        </div>

        <ul className="support-thread__list">
          {(messages || []).length ? (
            messages.map((msg) => {
              const mine = String(msg.sender_user_uuid) === String(actor?.uuid);
              const name = [msg.sender_first_name, msg.sender_last_name].filter(Boolean).join(' ')
                || (mine ? resolveCopy('common.you') : resolveCopy('support.bubbleLabel'));
              return (
                <li
                  key={msg.uuid || msg.id}
                  className={`support-thread__msg${mine ? ' is-me' : ''}${msg.is_internal ? ' is-internal' : ''}`}
                >
                  <div className="support-thread__msg-head">
                    <strong>{name}</strong>
                    {msg.is_internal ? <span className="badge badge--info">{resolveCopy('support.internalNote')}</span> : null}
                    <span className="tiny">{formatRelativeTime(msg.created_at || msg.createdAt)}</span>
                  </div>
                  <p>{msg.body}</p>
                </li>
              );
            })
          ) : (
            <li className="muted">{resolveCopy('support.emptyThread')}</li>
          )}
        </ul>

        <form className="support-thread__composer" onSubmit={onSend}>
          {isStaff ? (
            <label className="support-thread__internal">
              <input
                type="checkbox"
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
              />
              {resolveCopy('support.internalNote')}
            </label>
          ) : null}
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={resolveCopy('support.replyPlaceholder')}
            aria-label={resolveCopy('support.reply')}
          />
          <Button type="submit" variant="primary" loading={sending} disabled={!body.trim()}>
            {resolveCopy('support.reply')}
          </Button>
        </form>
      </section>

      {!isStaff ? (
        <p className="tiny">
          <Link to={ROUTES.SUPPORT}>{resolveCopy('support.yourTickets')}</Link>
        </p>
      ) : null}
    </div>
  );
}

export default SupportTicketPage;
