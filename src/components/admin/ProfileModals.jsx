import { useEffect, useState } from 'react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import StatusBadge from '@/components/common/StatusBadge';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';
import { formatDate, formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const fullName = (row) => [row?.first_name, row?.last_name].filter(Boolean).join(' ') || row?.name || '';
const asList = (data) => (Array.isArray(data) ? data : data?.rows || data?.items || []);

function Facts({ items }) {
  return (
    <dl className="cfx-facts">
      {items.filter(Boolean).map(([label, value]) => (
        <div key={label} className="cfx-facts__row">
          <dt>{resolveCopy(label)}</dt>
          <dd>{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }) {
  return (
    <section className="cfx-profile__section">
      <h3 className="cfx-profile__title">{resolveCopy(title)}</h3>
      {children}
    </section>
  );
}

/** Client profile (§03 "open client profiles"): identity, IB, brokers and IB history in one place. */
export function ClientProfileModal({ client, onClose }) {
  const [brokers, setBrokers] = useState(null);
  const [history, setHistory] = useState(null);
  const { run } = useApiAction();

  useEffect(() => {
    if (!client) return undefined;
    let alive = true;
    setBrokers(null);
    setHistory(null);
    const base = `${API_ROUTES.ADMIN_CLIENTS}/${encodeURIComponent(client.user_uuid)}`;
    run('get', `${base}/brokers`)
      .then((d) => { if (alive) setBrokers(asList(d)); })
      .catch(() => { if (alive) setBrokers([]); });
    run('get', `${base}/ib-history`)
      .then((d) => { if (alive) setHistory(asList(d)); })
      .catch(() => { if (alive) setHistory([]); });
    return () => { alive = false; };
  }, [client, run]);

  if (!client) return null;
  const ibName = (nickname) => nickname || resolveCopy('clients.history.noIb');

  return (
    <Modal open size="lg" title={fullName(client) || 'profile.client'} onClose={onClose}
      footer={<Button variant="primary" onClick={onClose}>common.close</Button>}>
      <div className="cfx-profile">
        <Facts
          items={[
            ['table.status', client.account_status ? <StatusBadge status={client.account_status} /> : null],
            ['clients.create.email', client.email || resolveCopy('clients.noLogin')],
            ['clients.create.phone', client.phone || '—'],
            ['clients.col.ib', client.ib_nickname || resolveCopy('clients.history.noIb')],
            ['clients.col.login', resolveCopy(client.has_login === false ? 'clients.noLogin' : 'clients.hasLogin')],
            ['table.createdAt', client.created_at ? formatDateTime(client.created_at) : '—'],
          ]}
        />
        <Section title="profile.brokers">
          {brokers === null ? <p className="tk-muted tk-small">{resolveCopy('common.loading')}</p> : null}
          {brokers && !brokers.length ? <p className="tk-muted tk-small">{resolveCopy('profile.noBrokers')}</p> : null}
          {brokers?.length ? (
            <ul className="cfx-profile__list">
              {brokers.map((b) => (
                <li key={b.uuid || b.broker_uuid}>
                  <strong>{b.broker_name}</strong>
                  {b.linked_at ? <span className="tk-muted tk-small">{formatDate(b.linked_at)}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </Section>
        <Section title="clients.history.title">
          {history === null ? <p className="tk-muted tk-small">{resolveCopy('common.loading')}</p> : null}
          {history && !history.length ? <p className="tk-muted tk-small">{resolveCopy('clients.history.empty')}</p> : null}
          {history?.length ? (
            <ul className="cfx-profile__list">
              {history.map((row) => (
                <li key={row.uuid}>
                  <span>
                    {resolveCopy(`clients.history.${row.action}`, {
                      from: ibName(row.from_ib_nickname),
                      to: ibName(row.to_ib_nickname),
                    })}
                  </span>
                  <span className="tk-muted tk-small">{formatDateTime(row.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </Section>
      </div>
    </Modal>
  );
}

/** IB profile (§03 "open IB profiles"): account, subscription, their clients and brokers. */
export function IbProfileModal({ ib, onClose }) {
  const [clients, setClients] = useState(null);
  const [brokers, setBrokers] = useState(null);
  const { run } = useApiAction();

  useEffect(() => {
    if (!ib) return undefined;
    let alive = true;
    setClients(null);
    setBrokers(null);
    const id = encodeURIComponent(ib.user_uuid);
    run('get', `${API_ROUTES.ADMIN_CLIENTS}?ib_user_uuid=${id}&pageSize=100`)
      .then((d) => { if (alive) setClients(asList(d)); })
      .catch(() => { if (alive) setClients([]); });
    run('get', `${API_ROUTES.IB_BROKERS}?ib_user_uuid=${id}&active=false&pageSize=100`)
      .then((d) => { if (alive) setBrokers(asList(d)); })
      .catch(() => { if (alive) setBrokers([]); });
    return () => { alive = false; };
  }, [ib, run]);

  if (!ib) return null;
  const subStatus = ib.subscription_status || 'none';

  return (
    <Modal open size="lg" title={ib.nickname || fullName(ib) || 'profile.ib'} onClose={onClose}
      footer={<Button variant="primary" onClick={onClose}>common.close</Button>}>
      <div className="cfx-profile">
        <Facts
          items={[
            ['profile.person', fullName(ib) || '—'],
            ['clients.create.email', ib.email || '—'],
            ['ibs.col.code', ib.ib_code || '—'],
            ['ibs.col.account', ib.account_status ? <StatusBadge status={ib.account_status} /> : null],
            ['ibs.col.subscription', `${resolveCopy(`ibs.sub.${subStatus}`)}${ib.subscription_ends_at ? ` · ${resolveCopy('ibs.sub.until', { date: formatDate(ib.subscription_ends_at) })}` : ''}`],
            ['table.createdAt', ib.created_at ? formatDateTime(ib.created_at) : '—'],
          ]}
        />
        <Section title="profile.clients">
          {clients === null ? <p className="tk-muted tk-small">{resolveCopy('common.loading')}</p> : null}
          {clients && !clients.length ? <p className="tk-muted tk-small">{resolveCopy('profile.noClients')}</p> : null}
          {clients?.length ? (
            <ul className="cfx-profile__list">
              {clients.map((c) => (
                <li key={c.user_uuid}>
                  <span>
                    <strong>{fullName(c) || c.email}</strong>
                    <span className="tk-muted tk-small"> · {c.email || resolveCopy('clients.noLogin')}</span>
                  </span>
                  {c.account_status ? <StatusBadge status={c.account_status} /> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </Section>
        <Section title="profile.brokers">
          {brokers === null ? <p className="tk-muted tk-small">{resolveCopy('common.loading')}</p> : null}
          {brokers && !brokers.length ? <p className="tk-muted tk-small">{resolveCopy('profile.noBrokers')}</p> : null}
          {brokers?.length ? (
            <ul className="cfx-profile__list">
              {brokers.map((b) => (
                <li key={b.uuid}>
                  <strong>{b.name}</strong>
                  <span className="tk-muted tk-small">{resolveCopy('brokers.groups.count', { n: b.client_count ?? 0 })}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </Section>
      </div>
    </Modal>
  );
}
