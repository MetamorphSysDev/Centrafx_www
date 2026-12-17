import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import ResourceListPage, { DEFAULT_COLUMNS } from '@/components/pages/ResourceListPage';
import StatusBadge from '@/components/common/StatusBadge';
import { SelectField } from '@/components/forms';
import SuspendIbModal from '@/components/admin/SuspendIbModal';
import ExtendSubscriptionModal from '@/components/admin/ExtendSubscriptionModal';
import EditNicknameModal from '@/components/admin/EditNicknameModal';
import CreateInvitationModal from '@/components/admin/CreateInvitationModal';
import { IbProfileModal } from '@/components/admin/ProfileModals';
import Button from '@/components/common/Button';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import Can from '@/components/guards/Can';
import { useApiAction } from '@/hooks/useApiAction';
import { usePermission } from '@/hooks/usePermission';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { ACCOUNT_STATUS, API_ROUTES } from '@/app/constants/app-constants';
import { fetchAdminIbs } from '@/store/features/adminIbs/adminIbsSlice';
import { triggerErrorNotification, triggerSuccessNotification } from '@/store/features/notificationsSlice';
import { formatDate } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const [IDENTITY, STATUS] = DEFAULT_COLUMNS;

const IB_COLUMNS = [
  {
    ...IDENTITY,
    getTitle: (row) => row.nickname || row.name,
    getSecondary: (row) => {
      const person = [row.first_name, row.last_name].filter(Boolean).join(' ');
      return [person, row.email].filter(Boolean).join(' · ');
    },
  },
  { key: 'ib_code', labelKey: 'ibs.col.code', mono: true },
  {
    key: 'client_count',
    labelKey: 'ibs.col.clients',
    mono: true,
    render: (row) => String(row.client_count ?? 0),
  },
  {
    key: 'subscription_status',
    labelKey: 'ibs.col.subscription',
    render: (row) => {
      const status = row.subscription_status || 'none';
      const until = row.subscription_ends_at ? formatDate(row.subscription_ends_at) : null;
      return (
        <span className="directory-link">
          <span className="directory-pill">{resolveCopy(`ibs.sub.${status}`)}</span>
          {until ? <span className="directory-row__secondary">{resolveCopy('ibs.sub.until', { date: until })}</span> : null}
        </span>
      );
    },
  },
  { ...STATUS, labelKey: 'ibs.col.account', render: (row) => <StatusBadge status={row.account_status || 'active'} /> },
];

const ACCOUNT_FILTERS = [
  { id: 'all', labelKey: 'clients.filter.all' },
  { id: ACCOUNT_STATUS.ACTIVE, labelKey: 'status.active' },
  { id: ACCOUNT_STATUS.SUSPENDED, labelKey: 'status.suspended' },
];

function serverFilterParams(filter) {
  if (filter === 'all') return {};
  return { account_status: filter };
}

const SUBSCRIPTION_OPTIONS = ['active', 'expired', 'cancelled', 'none'].map((id) => ({ value: id, labelKey: `ibs.sub.${id}` }));

function IbsPage() {
  const dispatch = useDispatch();
  const { hasPermission } = usePermission();
  const [subscription, setSubscription] = useState('');
  const [brokerFilter, setBrokerFilter] = useState('');
  const [brokers, setBrokers] = useState([]);
  const [suspendFor, setSuspendFor] = useState(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [profileFor, setProfileFor] = useState(null);
  const [extendFor, setExtendFor] = useState(null);
  const [nicknameFor, setNicknameFor] = useState(null);
  const [restoreFor, setRestoreFor] = useState(null);
  const [deleteFor, setDeleteFor] = useState(null);
  const { run } = useApiAction();
  const canListBrokers = hasPermission(DATA_PERMISSIONS.BROKER_LIST);

  useEffect(() => {
    if (!canListBrokers) return;
    run('get', `${API_ROUTES.IB_BROKERS}?active=false&pageSize=100`)
      .then((data) => setBrokers(Array.isArray(data) ? data : data?.rows || []))
      .catch(() => setBrokers([]));
  }, [canListBrokers, run]);

  const listExtras = useMemo(() => {
    const extra = {};
    if (subscription) extra.subscription_status = subscription;
    if (brokerFilter) extra.broker_uuid = brokerFilter;
    return extra;
  }, [subscription, brokerFilter]);

  const fetchBound = useCallback(
    (params = {}) => fetchAdminIbs({ ...listExtras, ...params }),
    [listExtras]
  );
  const reload = () => dispatch(fetchBound({}));
  const brokerOptions = useMemo(
    () => brokers.map((b) => ({
      value: b.uuid,
      label: b.owner_ib_nickname ? `${b.name} · ${b.owner_ib_nickname}` : b.name,
    })),
    [brokers]
  );

  const removeIb = async (row) => {
    try {
      await run('delete', `${API_ROUTES.ADMIN_IBS}/${encodeURIComponent(row.user_uuid)}`);
      dispatch(triggerSuccessNotification('ibs.done.deleted'));
      if (profileFor?.user_uuid === row.user_uuid) setProfileFor(null);
      reload();
    } catch (err) {
      dispatch(triggerErrorNotification(err?.message || 'common.error'));
    }
  };

  const restore = async (row) => {
    try {
      const result = await run('post', `${API_ROUTES.ADMIN_IBS}/${encodeURIComponent(row.user_uuid)}/restore`, { include_clients: true });
      dispatch(triggerSuccessNotification(resolveCopy('ibs.restore.done', { n: result?.clients_restored ?? 0 })));
      reload();
    } catch (err) {
      dispatch(triggerErrorNotification(err?.message || 'common.error'));
    }
  };

  const actions = useMemo(
    () => [
      {
        label: 'ibs.action.suspend', danger: true,
        permission: DATA_PERMISSIONS.USER_STATUS,
        show: (row) => row.account_status !== ACCOUNT_STATUS.SUSPENDED,
        onClick: (row) => setSuspendFor(row),
      },
      {
        label: 'ibs.action.restore',
        permission: DATA_PERMISSIONS.USER_STATUS,
        show: (row) => row.account_status === ACCOUNT_STATUS.SUSPENDED,
        onClick: (row) => setRestoreFor(row),
      },
      {
        label: 'ibs.action.extend',
        permission: DATA_PERMISSIONS.SUBSCRIPTION_EXTEND,
        onClick: (row) => setExtendFor(row),
      },
      {
        label: 'ibs.action.nickname',
        permission: DATA_PERMISSIONS.IB_EDIT,
        onClick: (row) => setNicknameFor(row),
      },
      {
        label: 'ibs.action.delete', danger: true,
        permission: DATA_PERMISSIONS.USER_DELETE,
        onClick: (row) => setDeleteFor(row),
      },
    ],
    []
  );

  return (
    <>
      <ResourceListPage
        titleKey="nav.ibs"
        subtitle="ibs.subtitle"
        sliceKey="adminIbs"
        fetchAction={fetchBound}
        columns={IB_COLUMNS}
        actions={actions}
        filters={ACCOUNT_FILTERS}
        serverFilterParams={serverFilterParams}
        countEndpoint={API_ROUTES.ADMIN_IBS}
        countParams={listExtras}
        emptyMessage="ibs.empty"
        onRowClick={(row) => setProfileFor(row)}
        secondaryAction={
          <span className="directory-actions-inline">
            <SelectField
              name="subscriptionFilter"
              aria-label={resolveCopy('ibs.col.subscription')}
              value={subscription}
              onChange={(e) => setSubscription(e.target.value)}
              placeholder="ibs.filter.anySubscription"
              options={SUBSCRIPTION_OPTIONS}
            />
            {canListBrokers ? (
              <SelectField
                name="brokerFilter"
                aria-label={resolveCopy('ibs.filter.broker')}
                value={brokerFilter}
                onChange={(e) => setBrokerFilter(e.target.value)}
                placeholder="ibs.filter.anyBroker"
                options={brokerOptions}
              />
            ) : null}
            <Can permission={DATA_PERMISSIONS.INVITATION_CREATE}>
              <Button variant="primary" onClick={() => setInviteOpen(true)}>ibs.action.invite</Button>
            </Can>
          </span>
        }
      />
      <SuspendIbModal
        ib={suspendFor}
        onClose={() => setSuspendFor(null)}
        onDone={(result) => {
          setSuspendFor(null);
          dispatch(triggerSuccessNotification(resolveCopy('ibs.suspend.done', { n: result?.clients_suspended ?? 0 })));
          reload();
        }}
      />
      <IbProfileModal ib={profileFor} onClose={() => setProfileFor(null)} />
      <CreateInvitationModal
        open={inviteOpen}
        initialRole="ib"
        onClose={() => setInviteOpen(false)}
        onCreated={() => dispatch(triggerSuccessNotification('invitations.done.created'))}
      />
      <ExtendSubscriptionModal ib={extendFor} onClose={() => setExtendFor(null)} onDone={reload} />
      {nicknameFor ? (
        <EditNicknameModal ib={nicknameFor} onClose={() => setNicknameFor(null)}
          onDone={() => { dispatch(triggerSuccessNotification('ibs.nickname.done')); reload(); }} />
      ) : null}
      <ConfirmDialog
        open={Boolean(restoreFor)}
        title="ibs.action.restore"
        message={
          restoreFor
            ? resolveCopy('ibs.confirm.restore', {
                name: restoreFor.nickname || [restoreFor.first_name, restoreFor.last_name].filter(Boolean).join(' ') || restoreFor.email || '',
              })
            : ''
        }
        confirmLabel="ibs.action.restore"
        onCancel={() => setRestoreFor(null)}
        onConfirm={() => {
          const row = restoreFor;
          setRestoreFor(null);
          restore(row);
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteFor)}
        title="ibs.action.delete"
        message={
          deleteFor
            ? resolveCopy('ibs.confirm.delete', {
                name: deleteFor.nickname || [deleteFor.first_name, deleteFor.last_name].filter(Boolean).join(' ') || deleteFor.email || '',
              })
            : ''
        }
        confirmLabel="common.delete"
        danger
        onCancel={() => setDeleteFor(null)}
        onConfirm={() => {
          const row = deleteFor;
          setDeleteFor(null);
          removeIb(row);
        }}
      />
    </>
  );
}

export default IbsPage;
