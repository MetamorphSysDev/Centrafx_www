import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createSupportTicket, fetchMySupportTickets } from '@/store/features/support/supportSlice';
import { triggerSuccessNotification, triggerErrorNotification } from '@/store/features/notificationsSlice';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function statusBadge(status) {
  const value = String(status || 'open').toLowerCase();
  if (value.includes('resolv') || value.includes('closed') || value === 'done') {
    return { label: 'Resolved', className: 'badge--success' };
  }
  if (value.includes('pending')) {
    return { label: 'Pending', className: 'badge--info' };
  }
  return { label: 'Open', className: 'badge--warn' };
}

function SupportPage() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((state) => state.support);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    dispatch(fetchMySupportTickets({}));
  }, [dispatch]);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSending(true);
    const result = await dispatch(
      createSupportTicket({ subject: subject.trim(), message: message.trim() })
    );
    setSending(false);
    if (createSupportTicket.fulfilled.match(result)) {
      setSubject('');
      setMessage('');
      dispatch(triggerSuccessNotification('support.sent'));
      dispatch(fetchMySupportTickets({}));
    } else {
      dispatch(triggerErrorNotification(result.payload?.message || 'common.tryAgain'));
    }
  };

  return (
    <div className="page page--support">
      <div className="page-head">
        <div>
          <h3>{resolveCopy('support.title')}</h3>
          <p>Tell us what’s broken or blocked.</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel__body">
            <form className="desk-form" onSubmit={onSubmit}>
              <div className="field">
                <label htmlFor="support-subject">Subject</label>
                <input
                  id="support-subject"
                  placeholder="Short summary"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="support-message">Message</label>
                <textarea
                  id="support-message"
                  rows={6}
                  placeholder="Describe the issue…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>
              <button className="btn--primary" type="submit" disabled={sending}>
                {sending ? resolveCopy('common.loading') : resolveCopy('support.send')}
              </button>
            </form>
          </div>
        </div>

        <div className="panel">
          <div className="panel__head">
            <h4>Your tickets</h4>
          </div>
          <div className="panel__body stack">
            {items?.length ? (
              items.map((ticket) => {
                const badge = statusBadge(ticket.status);
                const idLabel = ticket.number || ticket.id || ticket.uuid;
                return (
                  <div key={ticket.id || ticket.uuid}>
                    <strong>
                      {idLabel ? `#${String(idLabel).slice(0, 8)} ` : ''}
                      {ticket.subject || 'Support request'}
                    </strong>
                    <div className="tiny">
                      <span className={`badge ${badge.className}`}>{badge.label}</span>
                      {' · '}
                      {formatRelativeTime(ticket.updatedAt || ticket.createdAt)}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="muted">
                {loading ? resolveCopy('common.loading') : resolveCopy('common.noRecords')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SupportPage;
