import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createSupportTicket, fetchMySupportTickets } from '@/store/features/support/supportSlice';
import { triggerSuccessNotification, triggerErrorNotification } from '@/store/features/notificationsSlice';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { ROUTES } from '@/app/constants/app-constants';

function statusBadge(status) {
  const value = String(status || 'open').toLowerCase();
  if (value.includes('resolv') || value.includes('closed') || value === 'done') {
    return { label: resolveCopy('status.resolved'), className: 'badge--success' };
  }
  if (value.includes('pending')) {
    return { label: resolveCopy('status.pending'), className: 'badge--info' };
  }
  return { label: resolveCopy('status.open'), className: 'badge--warn' };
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
          <h1 className="display display--page">{resolveCopy('support.title')}</h1>
          <p>{resolveCopy('support.pageSubtitle')}</p>
        </div>
      </div>

      <div className="support-grid">
        <section className="plane">
            <form className="desk-form" onSubmit={onSubmit}>
              <div className="field">
                <label htmlFor="support-subject">{resolveCopy('support.subject')}</label>
                <input
                  id="support-subject"
                  placeholder={resolveCopy('support.subjectPlaceholder')}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="support-message">{resolveCopy('support.messageLabel')}</label>
                <textarea
                  id="support-message"
                  rows={6}
                  placeholder={resolveCopy('support.placeholder')}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>
              <div className="support-grid__actions">
                <Button type="submit" variant="primary" loading={sending}>
                  {resolveCopy(sending ? 'common.loading' : 'support.send')}
                </Button>
              </div>
            </form>
        </section>

        <section className="plane support-tickets" aria-labelledby="support-tickets-title">
          <h2 id="support-tickets-title" className="section-head__title">{resolveCopy('support.yourTickets')}</h2>
          <div className="support-tickets__list">
            {items?.length ? (
              items.map((ticket) => {
                const badge = statusBadge(ticket.status);
                const idLabel = ticket.number || ticket.id || ticket.uuid;
                const href = ROUTES.SUPPORT_TICKET.replace(':uuid', ticket.uuid || ticket.id);
                const unread = Boolean(ticket.requester_has_unread);
                return (
                  <Link key={ticket.id || ticket.uuid} to={href} className="support-tickets__item">
                    <strong>
                      {idLabel ? `#${String(idLabel).slice(0, 8)} ` : ''}
                      {ticket.subject || resolveCopy('support.untitled')}
                      {unread ? <span className="support-tickets__unread-dot" aria-hidden="true" /> : null}
                    </strong>
                    <div className="tiny">
                      <span className={`badge ${badge.className}`}>{badge.label}</span>
                      {' · '}
                      {formatRelativeTime(ticket.updatedAt || ticket.updated_at || ticket.createdAt)}
                    </div>
                  </Link>
                );
              })
            ) : (
              loading ? (
                <p className="muted">{resolveCopy('common.loading')}</p>
              ) : (
                <EmptyState compact title="support.noTickets" description="support.noTicketsBody" />
              )
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default SupportPage;
