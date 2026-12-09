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
import { initialsFrom, personLabel } from '@/utils/helpers/actorName';

function isStaffRole(role) {
  const value = String(role || '').toLowerCase();
  return value === 'admin' || value === 'staff';
}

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

  const setStatus = async (nextStatus) => {
    const result = await dispatch(patchSupportTicketStatus({ ticketUuid: uuid, status: nextStatus }));
    if (patchSupportTicketStatus.fulfilled.match(result)) {
      dispatch(triggerSuccessNotification('support.resolved'));
      dispatch(fetchSupportTicket(uuid));
    } else {
      dispatch(triggerErrorNotification(result.payload?.message || 'common.tryAgain'));
    }
  };

  const status = String(activeTicket?.status || '').toLowerCase();
  const priority = String(activeTicket?.priority || '').toLowerCase();
  const ticketId = String(activeTicket?.uuid || uuid || '').slice(0, 8);
  const actorName = personLabel(actor?.first_name, actor?.last_name, actor?.display_username || '');

  return (
    <div className="page page--support page--support-thread">
      <div className="page-head">
        <div>
          <button type="button" className="btn btn-ghost btn-sm support-thread__back" onClick={() => navigate(backTo)}>
            ← {resolveCopy('common.back')}
          </button>
          <p className="support-thread__eyebrow">{resolveCopy('support.threadTitle')}</p>
          <h1 className="display display--page">
            {activeTicket?.subject || resolveCopy('support.untitled')}
          </h1>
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
        <div className="support-thread__meta">
          <span className="badge badge--warn">{activeTicket?.status || '—'}</span>
          {priority ? <span className="badge badge--info">{priority}</span> : null}
          <span className="support-thread__meta-sep" aria-hidden="true">·</span>
          <span className="support-thread__meta-muted">
            {resolveCopy('support.updatedAgo', { time: formatRelativeTime(activeTicket?.updated_at) })}
          </span>
          {ticketId ? <span className="support-thread__meta-id">#{ticketId}</span> : null}
        </div>

        <ul className="support-thread__list">
          {(messages || []).length ? (
            <>
              <li className="support-thread__day" aria-hidden="true">
                <span>{resolveCopy('support.today')}</span>
              </li>
              {messages.map((msg) => {
                const mine = String(msg.sender_user_uuid) === String(actor?.uuid);
                const staffSender = isStaffRole(msg.sender_role);
                const senderName = personLabel(msg.sender_first_name, msg.sender_last_name);
                const label = mine
                  ? resolveCopy('common.you')
                  : staffSender
                    ? resolveCopy('support.deskName')
                    : senderName || resolveCopy('support.bubbleLabel');
                const markSource = mine
                  ? senderName || actorName
                  : staffSender
                    ? senderName || resolveCopy('support.deskName')
                    : senderName || label;

                return (
                  <li
                    key={msg.uuid}
                    className={[
                      'support-thread__msg',
                      mine ? 'is-me' : '',
                      !mine && staffSender ? 'is-staff' : '',
                      msg.is_internal ? 'is-internal' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="support-thread__avatar" aria-hidden="true">
                      {initialsFrom(markSource)}
                    </div>
                    <div className="support-thread__body">
                      <div className="support-thread__msg-head">
                        <strong>{label}</strong>
                        {msg.is_internal ? (
                          <span className="support-thread__chip">{resolveCopy('support.internalNote')}</span>
                        ) : null}
                        <time>{formatRelativeTime(msg.created_at)}</time>
                      </div>
                      <div className="support-thread__bubble">{msg.body}</div>
                    </div>
                  </li>
                );
              })}
            </>
          ) : (
            <li className="support-thread__empty muted">{resolveCopy('support.emptyThread')}</li>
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
          <div className="support-thread__composer-bar">
            <span className="support-thread__hint">{resolveCopy('support.replyHint')}</span>
            <Button type="submit" variant="primary" loading={sending} disabled={!body.trim()}>
              {resolveCopy('support.reply')}
            </Button>
          </div>
        </form>
      </section>

      {!isStaff ? (
        <p className="support-thread__foot-link">
          <Link to={ROUTES.SUPPORT}>{resolveCopy('support.yourTickets')}</Link>
        </p>
      ) : null}
    </div>
  );
}

export default SupportTicketPage;
