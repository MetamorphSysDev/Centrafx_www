import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import Alert from '@/components/common/Alert';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';
import { triggerErrorNotification, triggerSuccessNotification } from '@/store/features/notificationsSlice';
import { resolveCopy } from '@/utils/helpers/copy';
import SelectField from '@/components/forms/SelectField';

const name = (c) => c.display_name || [c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || '';

/** Brokers tab: clients grouped under each broker, plus a combined list (§03). */
function BrokerClientGroups() {
  const dispatch = useDispatch();
  const [data, setData] = useState(null);
  const { run, error } = useApiAction();
  const save = useApiAction();

  const load = useCallback(() => {
    run('get', `${API_ROUTES.IB_BROKERS}/client-groups`).then(setData).catch(() => setData(null));
  }, [run]);
  useEffect(load, [load]);

  const link = async (clientUuid, brokerUuid) => {
    if (!brokerUuid) return;
    try {
      await save.run('post', `${API_ROUTES.IB_CLIENTS}/${encodeURIComponent(clientUuid)}/brokers`, { broker_uuid: brokerUuid });
      dispatch(triggerSuccessNotification('brokers.groups.linked'));
      load();
    } catch (err) {
      dispatch(triggerErrorNotification(err?.message || 'common.error'));
    }
  };

  const unlink = async (clientUuid, brokerUuid) => {
    try {
      await save.run('delete', `${API_ROUTES.IB_CLIENTS}/${encodeURIComponent(clientUuid)}/brokers/${encodeURIComponent(brokerUuid)}`);
      load();
    } catch (err) {
      dispatch(triggerErrorNotification(err?.message || 'common.error'));
    }
  };

  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!data) return <p className="tk-empty">{resolveCopy('common.loading')}</p>;
  const activeBrokers = data.groups.filter((g) => g.broker.is_active !== false);

  return (
    <div className="stack">
      {data.groups.map(({ broker, clients }) => (
        <section key={broker.uuid} className="tk-panel">
          <p className="tk-eyebrow">{broker.name} · {resolveCopy('brokers.groups.count', { n: clients.length })}</p>
          {clients.length ? (
            <ul className="tk-rows">
              {clients.map((c) => (
                <li key={c.user_uuid} className="tk-clientrow">
                  <div className="tk-clientrow__who">
                    <strong>{name(c)}</strong>
                    <span className="tk-muted tk-small">{c.email || resolveCopy('clients.noLogin')}</span>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={save.busy}
                    onClick={() => unlink(c.user_uuid, broker.uuid)}>
                    {resolveCopy('brokers.groups.remove')}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tk-muted tk-small">{resolveCopy('brokers.groups.none')}</p>
          )}
        </section>
      ))}
      <section className="tk-panel">
        <p className="tk-eyebrow">{resolveCopy('brokers.groups.without', { n: data.without_broker.length })}</p>
        {data.without_broker.length ? (
          <ul className="tk-rows">
            {data.without_broker.map((c) => (
              <li key={c.user_uuid} className="tk-clientrow">
                <div className="tk-clientrow__who">
                  <strong>{name(c)}</strong>
                  <span className="tk-muted tk-small">{c.email || resolveCopy('clients.noLogin')}</span>
                </div>
                {activeBrokers.length ? (
                  <SelectField
                    className="tk-clientrow__pick"
                    size="sm"
                    value=""
                    disabled={save.busy}
                    placeholder="brokers.groups.assign"
                    aria-label={resolveCopy('brokers.groups.assign')}
                    onChange={(e) => e.target.value && link(c.user_uuid, e.target.value)}
                    options={activeBrokers.map(({ broker }) => ({ value: broker.uuid, label: broker.name }))}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="tk-muted tk-small">{resolveCopy('brokers.groups.allGrouped')}</p>
        )}
      </section>
      <p className="tk-muted tk-small">{resolveCopy('brokers.groups.total', { n: data.all_clients.length })}</p>
    </div>
  );
}

export default BrokerClientGroups;
