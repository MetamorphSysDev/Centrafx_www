import { useCallback, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import clsx from 'clsx';
import ResourceListPage from '@/components/pages/ResourceListPage';
import StatusBadge from '@/components/common/StatusBadge';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import Can from '@/components/guards/Can';
import BrokerFormModal from '@/components/admin/BrokerFormModal';
import BrokerClientGroups from '@/components/admin/BrokerClientGroups';
import { useAuth } from '@/hooks/useAuth';
import { useApiAction } from '@/hooks/useApiAction';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { API_ROUTES } from '@/app/constants/app-constants';
import { fetchBrokers } from '@/store/features/brokers/brokersSlice';
import {
  triggerErrorNotification,
  triggerSuccessNotification,
} from '@/store/features/notificationsSlice';
import { resolveCopy } from '@/utils/helpers/copy';

function safeHttpsUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Brokers tab (§03): each broker with its external affiliation/signup link, plus clients
 * grouped by broker. Broker links are separate from portal invitation links.
 */
function BrokersPage() {
  const dispatch = useDispatch();
  const { actor } = useAuth();
  const { run } = useApiAction();
  const isIb = actor?.primary_role === 'ib';
  const [view, setView] = useState('brokers');
  const [form, setForm] = useState(null);
  const [toggleFor, setToggleFor] = useState(null);
  // Include inactive brokers so they can be switched back on.
  const fetchAll = useCallback((params = {}) => fetchBrokers({ active: 'false', ...params }), []);

  const copyLink = useCallback(
    async (url) => {
      try {
        await navigator.clipboard.writeText(url);
        dispatch(triggerSuccessNotification('common.linkCopied'));
      } catch {
        dispatch(triggerErrorNotification('common.copyFailed'));
      }
    },
    [dispatch]
  );

  const applyActive = async (broker, isActive) => {
    try {
      await run('patch', `${API_ROUTES.IB_BROKERS}/${encodeURIComponent(broker.uuid)}`, { is_active: isActive });
      dispatch(triggerSuccessNotification(isActive ? 'brokers.reactivated' : 'brokers.deactivated'));
      setToggleFor(null);
      dispatch(fetchAll({}));
    } catch (err) {
      dispatch(triggerErrorNotification(err?.message || 'common.error'));
    }
  };

  const columns = useMemo(
    () => [
      {
        key: 'name',
        labelKey: 'table.name',
        kind: 'identity',
        getSecondary: (row) =>
          isIb ? resolveCopy('brokers.groups.count', { n: row.client_count ?? 0 })
            : [row.owner_ib_nickname, resolveCopy('brokers.groups.count', { n: row.client_count ?? 0 })].filter(Boolean).join(' · '),
      },
      {
        key: 'affiliation_url',
        labelKey: 'brokers.col.link',
        wide: true,
        render: (row) => {
          const url = safeHttpsUrl(row.affiliation_url || row.website_url);
          if (!url) return <span className="directory-row__secondary">{resolveCopy('brokers.noLink')}</span>;
          return (
            <span className="directory-link">
              <a className="directory-link__url" href={url} target="_blank" rel="noopener noreferrer">
                {url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
              </a>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  copyLink(url);
                }}
              >
                {resolveCopy('common.copyLink')}
              </button>
            </span>
          );
        },
      },
      {
        key: 'status',
        labelKey: 'table.status',
        align: 'end',
        render: (row) => <StatusBadge status={row.is_active === false ? 'inactive' : 'active'} />,
      },
    ],
    [copyLink, isIb]
  );

  const actions = [
    {
      label: 'common.edit',
      permission: DATA_PERMISSIONS.BROKER_EDIT,
      onClick: (row) => setForm({ broker: row }),
    },
    {
      label: 'brokers.action.deactivate',
      permission: DATA_PERMISSIONS.BROKER_EDIT,
      danger: true,
      show: (row) => row.is_active !== false,
      onClick: (row) => setToggleFor({ broker: row, next: false }),
    },
    {
      label: 'brokers.action.reactivate',
      permission: DATA_PERMISSIONS.BROKER_EDIT,
      show: (row) => row.is_active === false,
      onClick: (row) => setToggleFor({ broker: row, next: true }),
    },
  ];

  const tabs = (
    <span className="directory-actions-inline" role="tablist">
      {isIb
        ? ['brokers', 'groups'].map((id) => (
            <button key={id} type="button" role="tab" aria-selected={view === id}
              className={clsx('directory-chip', view === id && 'is-active')} onClick={() => setView(id)}>
              {resolveCopy(`brokers.view.${id}`)}
            </button>
          ))
        : null}
      <Can permission={DATA_PERMISSIONS.BROKER_CREATE}>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ broker: null })}>
          {resolveCopy('brokers.form.open')}
        </button>
      </Can>
    </span>
  );

  return (
    <>
      {view === 'groups' ? (
        <div className="page page--directory">
          <div className="page-head">
            <div className="page-head__text">
              <h1>{resolveCopy('nav.brokers')}</h1>
              <p>{resolveCopy('brokers.groups.subtitle')}</p>
            </div>
            <div className="chip-row">{tabs}</div>
          </div>
          <BrokerClientGroups />
        </div>
      ) : (
        <ResourceListPage
          titleKey="nav.brokers"
          subtitle="brokers.subtitle"
          sliceKey="brokers"
          fetchAction={fetchAll}
          columns={columns}
          actions={actions}
          searchKeys={['name', 'slug', 'affiliation_url', 'owner_ib_nickname']}
          emptyMessage="brokers.empty"
          secondaryAction={tabs}
        />
      )}
      {form ? (
        <BrokerFormModal
          broker={form.broker}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            dispatch(triggerSuccessNotification('brokers.form.saved'));
            dispatch(fetchAll({}));
          }}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(toggleFor)}
        title={toggleFor?.next ? 'brokers.action.reactivate' : 'brokers.action.deactivate'}
        message={
          toggleFor?.next
            ? resolveCopy('brokers.reactivateConfirm', { name: toggleFor?.broker?.name || '' })
            : resolveCopy('brokers.deactivateConfirm', { name: toggleFor?.broker?.name || '' })
        }
        confirmLabel={toggleFor?.next ? 'brokers.action.reactivate' : 'brokers.action.deactivate'}
        danger={!toggleFor?.next}
        onCancel={() => setToggleFor(null)}
        onConfirm={() => toggleFor && applyActive(toggleFor.broker, toggleFor.next)}
      />
    </>
  );
}

export default BrokersPage;
