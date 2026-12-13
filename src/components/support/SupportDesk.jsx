import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { generatePath, Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import { createSupportTicket, fetchSupport } from '@/store/features/support/supportSlice';
import { triggerErrorNotification, triggerSuccessNotification } from '@/store/features/notificationsSlice';
import Button from '@/components/common/Button';
import Modal from '@/components/common/Modal';
import StatusBadge from '@/components/common/StatusBadge';
import SkeletonList from '@/components/common/SkeletonList';
import SupportThread from '@/components/support/SupportThread';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const PAGE_SIZE = 20;

const STAFF_FILTERS = [
  { id: 'needs_reply', labelKey: 'support.filter.needsReply' },
  { id: 'active', labelKey: 'support.filter.active' },
  { id: 'resolved', labelKey: 'support.filter.resolved' },
  { id: 'all', labelKey: 'support.filter.all' },
];

const REQUESTER_FILTERS = [
  { id: 'all', labelKey: 'support.filter.all' },
  { id: 'active', labelKey: 'support.filter.activeMine' },
  { id: 'resolved', labelKey: 'support.filter.resolved' },
];

function NewTicketModal({ open, onClose, onCreated }) {
  const dispatch = useDispatch();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSending(true);
    const result = await dispatch(createSupportTicket({ subject: subject.trim(), message: message.trim() }));
    setSending(false);
    if (createSupportTicket.fulfilled.match(result)) {
      setSubject('');
      setMessage('');
      dispatch(triggerSuccessNotification('support.sent'));
      onCreated?.(result.payload);
    } else {
      dispatch(triggerErrorNotification(result.payload?.message || 'common.tryAgain'));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="support.newRequest">
      <form className="desk-form support-new" onSubmit={submit}>
        <div className="field">
          <label htmlFor="support-subject">{resolveCopy('support.subject')}</label>
          <input
            id="support-subject"
            placeholder={resolveCopy('support.subjectPlaceholder')}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={160}
            required
            autoFocus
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
            dir="auto"
          />
        </div>
        <div className="support-new__actions">
          <Button type="button" variant="ghost" onClick={onClose}>
            {resolveCopy('common.cancel')}
          </Button>
          <Button type="submit" variant="primary" loading={sending} disabled={!subject.trim() || !message.trim()}>
            {resolveCopy('support.send')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TicketRow({ ticket, staff, href, selected }) {
  const status = String(ticket.status || 'open').toLowerCase();
  const active = status === 'open' || status === 'in_progress';
  const unread = staff ? active && ticket.last_from_requester : Boolean(ticket.requester_has_unread);
  const fromYou = !staff && ticket.last_from_requester;
  const who = staff ? ticket.requester_name || ticket.requester_email : null;
  const preview = ticket.last_message_preview;

  return (
    <li>
      <Link
        to={href}
        className={clsx('support-row', unread && 'support-row--unread', selected && 'support-row--selected')}
        aria-current={selected ? 'true' : undefined}
      >
        <span className="support-row__dot" aria-hidden="true" />
        <span className="support-row__main">
          <span className="support-row__top">
            <strong className="support-row__subject" dir="auto">
              {ticket.subject || resolveCopy('support.untitled')}
            </strong>
            <time className="support-row__time" dateTime={ticket.updated_at}>
              {formatRelativeTime(ticket.updated_at)}
            </time>
          </span>
          <span className="support-row__sub">
            {who ? <span className="support-row__who" dir="auto">{who}</span> : null}
            <span className="support-row__no">#{String(ticket.uuid || '').slice(0, 8)}</span>
          </span>
          {preview ? (
            <span className="support-row__preview" dir="auto">
              {fromYou ? <b>{resolveCopy('support.youPrefix')} </b> : null}
              {preview}
            </span>
          ) : null}
          <span className="support-row__tags">
            <StatusBadge status={status} />
            {staff && unread ? <span className="support-row__flag">{resolveCopy('support.needsReply')}</span> : null}
            {!staff && unread ? <span className="support-row__flag">{resolveCopy('support.newReply')}</span> : null}
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * The support desk: a searchable, filterable ticket list beside a reading pane.
 * Staff see every ticket (inbox); clients and IBs see their own. Filters, search and page live in the URL,
 * so opening a ticket and coming back keeps your place.
 */
function SupportDesk({ staff = false, listPath, ticketPath, titleKey, subtitleKey }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { uuid } = useParams();
  const [params, setParams] = useSearchParams();
  const { items, total, loading, facets, error } = useSelector((state) => state.support);
  const filters = staff ? STAFF_FILTERS : REQUESTER_FILTERS;
  const status = params.get('status') || (staff ? 'active' : 'all');
  const q = params.get('q') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [draft, setDraft] = useState(q);
  const [composerOpen, setComposerOpen] = useState(false);
  const searchRef = useRef(null);

  const load = useCallback(() => {
    dispatch(fetchSupport({ status, q: q || undefined, page, pageSize: PAGE_SIZE }));
  }, [dispatch, status, q, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => setDraft(q), [q]);

  // Opening a request marks its reply as read on the server; refresh the list so the dot clears.
  useEffect(() => {
    if (staff || !uuid) return undefined;
    const id = setTimeout(load, 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uuid, staff]);

  // Search as you type, a beat after the last key.
  useEffect(() => {
    if (draft === q) return undefined;
    const id = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (draft.trim()) next.set('q', draft.trim());
      else next.delete('q');
      next.delete('page');
      setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(id);
  }, [draft, q, params, setParams]);

  // "/" jumps to search, like most inboxes.
  useEffect(() => {
    const onKey = (event) => {
      const tag = event.target?.tagName;
      if (event.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const setFilter = (id) => {
    const next = new URLSearchParams(params);
    next.set('status', id);
    next.delete('page');
    setParams(next);
  };

  const setPage = (n) => {
    const next = new URLSearchParams(params);
    if (n > 1) next.set('page', String(n));
    else next.delete('page');
    setParams(next);
  };

  const query = params.toString() ? `?${params.toString()}` : '';
  const hrefFor = (ticket) => `${generatePath(ticketPath, { uuid: ticket.uuid || ticket.id })}${query}`;
  const totalPages = Math.max(1, Math.ceil((total || 0) / PAGE_SIZE));
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(total || 0, page * PAGE_SIZE);
  const countFor = (id) => (facets ? facets[id] : null);

  const emptyKey = useMemo(() => {
    if (q) return ['support.emptySearch', 'support.emptySearchBody'];
    if (staff && status === 'needs_reply') return ['support.emptyNeedsReply', 'support.emptyNeedsReplyBody'];
    if (status === 'resolved') return ['support.emptyResolved', 'support.emptyResolvedBody'];
    return staff ? ['supportInbox.empty', 'support.emptyInboxBody'] : ['support.noTickets', 'support.noTicketsBody'];
  }, [q, staff, status]);

  return (
    <div className={clsx('page support-desk', uuid && 'support-desk--reading')}>
      <div className="page-head support-desk__head">
        <div>
          <h1>{resolveCopy(titleKey)}</h1>
          <p>{resolveCopy(subtitleKey)}</p>
        </div>
        {!staff ? (
          <Button type="button" variant="primary" onClick={() => setComposerOpen(true)}>
            + {resolveCopy('support.newRequest')}
          </Button>
        ) : null}
      </div>

      <div className="support-desk__body">
        <section className="support-desk__list" aria-label={resolveCopy('support.listLabel')}>
          <div className="support-desk__tools">
            <label className="support-search">
              <span className="sr-only">{resolveCopy('support.search')}</span>
              <svg viewBox="0 0 20 20" aria-hidden="true" className="support-search__icon">
                <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d="m14 14 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input
                ref={searchRef}
                type="search"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={resolveCopy(staff ? 'support.searchStaff' : 'support.searchMine')}
              />
              <kbd className="support-search__kbd" aria-hidden="true">/</kbd>
            </label>
            <div className="support-filters" role="tablist" aria-label={resolveCopy('support.filterLabel')}>
              {filters.map((f) => {
                const n = countFor(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={status === f.id}
                    className={clsx('support-filter', status === f.id && 'support-filter--on', f.id === 'needs_reply' && 'support-filter--hot')}
                    onClick={() => setFilter(f.id)}
                  >
                    {resolveCopy(f.labelKey)}
                    {n != null ? <span className="support-filter__n">{n}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>

          {error ? <p className="support-desk__error" role="alert">{error}</p> : null}

          {loading && !items?.length ? (
            <SkeletonList rows={6} />
          ) : items?.length ? (
            <ul className={clsx('support-rows', loading && 'support-rows--busy')} aria-busy={loading || undefined}>
              {items.map((ticket) => (
                <TicketRow
                  key={ticket.uuid || ticket.id}
                  ticket={ticket}
                  staff={staff}
                  href={hrefFor(ticket)}
                  selected={uuid && String(uuid) === String(ticket.uuid || ticket.id)}
                />
              ))}
            </ul>
          ) : (
            <div className="support-desk__empty">
              <p className="support-desk__empty-title">{resolveCopy(emptyKey[0])}</p>
              <p>{resolveCopy(emptyKey[1])}</p>
              {q ? (
                <Button type="button" variant="secondary" size="sm" onClick={() => setDraft('')}>
                  {resolveCopy('support.clearSearch')}
                </Button>
              ) : !staff ? (
                <Button type="button" variant="primary" size="sm" onClick={() => setComposerOpen(true)}>
                  {resolveCopy('support.newRequest')}
                </Button>
              ) : null}
            </div>
          )}

          {total > PAGE_SIZE ? (
            <nav className="support-pager" aria-label={resolveCopy('common.pageOf', { page, total: totalPages })}>
              <span>{resolveCopy('support.range', { from, to, total })}</span>
              <span className="support-pager__btns">
                <Button type="button" variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  {resolveCopy('common.previous')}
                </Button>
                <Button type="button" variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                  {resolveCopy('common.next')}
                </Button>
              </span>
            </nav>
          ) : null}
        </section>

        <section className="support-desk__pane" aria-live="polite">
          {uuid ? (
            <SupportThread
              uuid={uuid}
              staff={staff}
              onBack={() => navigate(`${listPath}${query}`)}
              onChanged={load}
            />
          ) : (
            <div className="support-desk__placeholder">
              <svg viewBox="0 0 48 48" aria-hidden="true">
                <path d="M8 12h32v20H20l-8 6v-6H8z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              </svg>
              <p>{resolveCopy(staff ? 'support.pickStaff' : 'support.pickMine')}</p>
            </div>
          )}
        </section>
      </div>

      {!staff ? (
        <NewTicketModal
          open={composerOpen}
          onClose={() => setComposerOpen(false)}
          onCreated={(ticket) => {
            setComposerOpen(false);
            load();
            const id = ticket?.uuid || ticket?.ticket?.uuid;
            if (id) navigate(generatePath(ticketPath, { uuid: id }));
          }}
        />
      ) : null}
    </div>
  );
}

export default SupportDesk;
