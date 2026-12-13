import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import {
  clearActiveTicket,
  fetchSupportTicket,
  patchSupportTicketStatus,
  postSupportMessage,
} from '@/store/features/support/supportSlice';
import { triggerErrorNotification, triggerSuccessNotification } from '@/store/features/notificationsSlice';
import Button from '@/components/common/Button';
import StatusBadge from '@/components/common/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { formatBeirutDateTime, formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

/**
 * One support conversation: header with status actions, the message history and a composer.
 * Rendered inside the support desk's reading pane (desktop) or on its own (phone).
 */
function SupportThread({ uuid, staff = false, onBack, onChanged }) {
  const dispatch = useDispatch();
  const { actor } = useAuth();
  const { activeTicket, messages, ticketLoading } = useSelector((state) => state.support);
  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (!uuid) return undefined;
    setBody('');
    setIsInternal(false);
    dispatch(fetchSupportTicket(uuid));
    return () => {
      dispatch(clearActiveTicket());
    };
  }, [dispatch, uuid]);

  // Newest message in view when a thread opens or a reply lands.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages?.length, uuid]);

  const status = String(activeTicket?.status || '').toLowerCase();
  const closed = status === 'resolved' || status === 'closed';

  const onSend = async (event) => {
    event?.preventDefault();
    if (!body.trim() || !uuid) return;
    setSending(true);
    const result = await dispatch(
      postSupportMessage({ ticketUuid: uuid, body: body.trim(), isInternal: staff && isInternal })
    );
    setSending(false);
    if (postSupportMessage.fulfilled.match(result)) {
      setBody('');
      setIsInternal(false);
      dispatch(fetchSupportTicket(uuid));
      onChanged?.();
    } else {
      dispatch(triggerErrorNotification(result.payload?.message || 'common.tryAgain'));
    }
  };

  const onKeyDown = (event) => {
    // Cmd/Ctrl + Enter sends, plain Enter keeps writing.
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) onSend(event);
  };

  const setStatus = async (next) => {
    const result = await dispatch(patchSupportTicketStatus({ ticketUuid: uuid, status: next }));
    if (patchSupportTicketStatus.fulfilled.match(result)) {
      dispatch(triggerSuccessNotification(next === 'resolved' ? 'support.resolved' : 'support.statusSaved'));
      dispatch(fetchSupportTicket(uuid));
      onChanged?.();
    } else {
      dispatch(triggerErrorNotification(result.payload?.message || 'common.tryAgain'));
    }
  };

  if (!activeTicket && ticketLoading) {
    return (
      <div className="support-thread support-thread--loading" aria-busy="true">
        <span className="tk-skel tk-skel--title" />
        <span className="tk-skel tk-skel--line" />
        <span className="tk-skel tk-skel--short" />
      </div>
    );
  }

  const ticketNo = String(activeTicket?.uuid || uuid || '').slice(0, 8);

  return (
    <article className="support-thread" aria-labelledby="support-thread-title">
      <header className="support-thread__head">
        {onBack ? (
          <button type="button" className="support-thread__back" onClick={onBack}>
            <span aria-hidden="true" className="tk-arrow">←</span> {resolveCopy('support.backToList')}
          </button>
        ) : null}
        <div className="support-thread__titles">
          <h2 id="support-thread-title" className="support-thread__title">
            {activeTicket?.subject || resolveCopy('support.untitled')}
          </h2>
          <p className="support-thread__meta">
            <StatusBadge status={status || 'open'} />
            <span>#{ticketNo}</span>
            {activeTicket?.created_at ? (
              <span>{resolveCopy('support.openedOn', { when: formatBeirutDateTime(activeTicket.created_at) })}</span>
            ) : null}
          </p>
        </div>
        {staff ? (
          <div className="support-thread__actions">
            {!closed && status !== 'in_progress' ? (
              <Button type="button" variant="secondary" size="sm" onClick={() => setStatus('in_progress')}>
                {resolveCopy('support.markInProgress')}
              </Button>
            ) : null}
            {!closed ? (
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
      </header>

      <ol className="support-thread__list" ref={listRef}>
        {(messages || []).length ? (
          messages.map((msg) => {
            const mine = String(msg.sender_user_uuid) === String(actor?.uuid);
            // Staff read the thread from the team's side: every team message sits on the right.
            const teamSide = staff
              ? String(msg.sender_user_uuid) !== String(activeTicket?.requester_user_uuid)
              : mine;
            const name =
              (mine ? resolveCopy('common.you') : null) ||
              [msg.sender_first_name, msg.sender_last_name].filter(Boolean).join(' ') ||
              resolveCopy('support.team');
            return (
              <li
                key={msg.uuid || msg.id}
                className={clsx('support-msg', teamSide && 'support-msg--mine', msg.is_internal && 'support-msg--internal')}
              >
                <div className="support-msg__head">
                  <strong>{name}</strong>
                  {msg.is_internal ? <span className="support-msg__tag">{resolveCopy('support.internalTag')}</span> : null}
                  <time dateTime={msg.created_at} title={formatBeirutDateTime(msg.created_at)}>
                    {formatRelativeTime(msg.created_at || msg.createdAt)}
                  </time>
                </div>
                <p className="support-msg__body" dir="auto">{msg.body}</p>
              </li>
            );
          })
        ) : (
          <li className="support-thread__empty">{resolveCopy('support.emptyThread')}</li>
        )}
      </ol>

      {closed && !staff ? (
        <p className="support-thread__closed">{resolveCopy('support.closedNote')}</p>
      ) : null}

      <form className={clsx('support-composer', isInternal && 'support-composer--internal')} onSubmit={onSend}>
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={resolveCopy(isInternal ? 'support.internalPlaceholder' : 'support.replyPlaceholder')}
          aria-label={resolveCopy('support.reply')}
          dir="auto"
        />
        <div className="support-composer__bar">
          {staff ? (
            <label className="support-composer__internal">
              <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} />
              {resolveCopy('support.internalNote')}
            </label>
          ) : (
            <span className="support-composer__hint">{resolveCopy('support.sendHint')}</span>
          )}
          <Button type="submit" variant="primary" size="sm" loading={sending} disabled={!body.trim()}>
            {resolveCopy(isInternal ? 'support.addNote' : 'support.reply')}
          </Button>
        </div>
      </form>
    </article>
  );
}

export default SupportThread;
