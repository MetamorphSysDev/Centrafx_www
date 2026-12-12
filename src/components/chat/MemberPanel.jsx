import { useMemo, useState } from 'react';
import { resolveCopy } from '@/utils/helpers/copy';
import { initialsOf, personHue } from './personColor';

const HOST_ROLES = new Set(['ib', 'admin', 'staff', 'signal_provider']);
const nameOf = (m) =>
  m.displayName || m.displayUsername || m.display_username || [m.firstName ?? m.first_name, m.lastName ?? m.last_name].filter(Boolean).join(' ') || m.email || '—';

/**
 * Who is in the room. Hosts (IBs, staff, providers) are listed first; everyone else is searchable.
 * 250 people is one short scroll with search; the list never renders more than it needs.
 */
function MemberPanel({ members = [], loading, onClose, roleLabel, currentUserId }) {
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(60);
  const { hosts, people, total } = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = members
      .map((m) => ({ id: m.id || m.userUuid || m.user_uuid || m.uuid, name: nameOf(m), role: m.role || m.primaryRole || m.primary_role }))
      .filter((m) => !needle || m.name.toLowerCase().includes(needle));
    rows.sort((a, b) => a.name.localeCompare(b.name));
    return {
      hosts: rows.filter((m) => HOST_ROLES.has(m.role)),
      people: rows.filter((m) => !HOST_ROLES.has(m.role)),
      total: members.length,
    };
  }, [members, q]);

  const row = (m) => (
    <li key={m.id} className="chat-members__row" style={{ '--hue': personHue(m.id) }}>
      <span className="chat-msg__avatar" aria-hidden="true">{initialsOf(m.name)}</span>
      <span className="chat-members__name" dir="auto">
        {m.name}
        {String(m.id) === String(currentUserId) ? <span className="chat-members__you"> · {resolveCopy('chat.you')}</span> : null}
      </span>
      {HOST_ROLES.has(m.role) ? <span className="chat-msg__role">{roleLabel(m.role)}</span> : null}
    </li>
  );

  return (
    <aside className="chat-members" aria-label={resolveCopy('chat.members')}>
      <header className="chat-members__head">
        <h2>{resolveCopy('chat.membersCount', { n: total })}</h2>
        {onClose ? (
          <button type="button" className="chat-members__close" onClick={onClose} aria-label={resolveCopy('common.close')}>×</button>
        ) : null}
      </header>
      <label className="chat-members__search">
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(60); }} placeholder={resolveCopy('chat.searchMembers')} aria-label={resolveCopy('chat.searchMembers')} />
      </label>
      <div className="chat-members__list">
        {loading && !members.length ? <p className="chat-members__empty">{resolveCopy('common.loading')}</p> : null}
        {hosts.length ? (
          <>
            <p className="chat-members__group">{resolveCopy('chat.hosts')}</p>
            <ul>{hosts.map(row)}</ul>
          </>
        ) : null}
        {people.length ? (
          <>
            <p className="chat-members__group">{resolveCopy('chat.everyone', { n: people.length })}</p>
            <ul>{people.slice(0, limit).map(row)}</ul>
            {people.length > limit ? (
              <button type="button" className="btn btn-ghost btn-sm chat-members__more" onClick={() => setLimit((n) => n + 120)}>
                {resolveCopy('chat.showMore', { n: people.length - limit })}
              </button>
            ) : null}
          </>
        ) : null}
        {!loading && !hosts.length && !people.length ? <p className="chat-members__empty">{resolveCopy('chat.noMembers')}</p> : null}
      </div>
    </aside>
  );
}

export default MemberPanel;
