import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import ResourceListPage, { DEFAULT_COLUMNS } from '@/components/pages/ResourceListPage';
import Can from '@/components/guards/Can';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { SelectField } from '@/components/forms';
import CreateClientModal from '@/components/admin/CreateClientModal';
import InviteRecordModal from '@/components/admin/InviteRecordModal';
import ClientHistoryModal from '@/components/admin/ClientHistoryModal';
import { ClientProfileModal } from '@/components/admin/ProfileModals';
import { usePermission } from '@/hooks/usePermission';
import { useApiAction } from '@/hooks/useApiAction';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { ACCOUNT_STATUS, API_ROUTES } from '@/app/constants/app-constants';
import { fetchClients } from '@/store/features/clients/clientsSlice';
import { fetchAdminIbs } from '@/store/features/adminIbs/adminIbsSlice';
import { triggerErrorNotification, triggerSuccessNotification } from '@/store/features/notificationsSlice';
import { resolveCopy } from '@/utils/helpers/copy';
import ReassignIbModal, { ibLabel } from './ReassignIbModal';

const STATUS_FILTERS = [
  { id: 'all', labelKey: 'clients.filter.all' },
  { id: ACCOUNT_STATUS.ACTIVE, labelKey: 'status.active' },
  { id: ACCOUNT_STATUS.SUSPENDED, labelKey: 'status.suspended' },
  { id: ACCOUNT_STATUS.PENDING_VERIFICATION, labelKey: 'status.pending_verification' },
  { id: 'no_login', labelKey: 'clients.filter.noLogin' },
];

const clientPath = (row, suffix) => `${API_ROUTES.ADMIN_CLIENTS}/${encodeURIComponent(row.user_uuid)}/${suffix}`;

function serverFilterParams(filter) {
  if (filter === 'all') return {};
  if (filter === 'no_login') return { has_login: false };
  return { account_status: filter };
}

function ClientsPage() {
  const dispatch = useDispatch();
  const { hasPermission } = usePermission();
  const canListIbs = hasPermission(DATA_PERMISSIONS.IB_LIST);
  const clients = useSelector((state) => state.clients.items || []);
  const ibs = useSelector((state) => state.adminIbs.items || []);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [reassignClient, setReassignClient] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteFor, setInviteFor] = useState(null);
  const [historyFor, setHistoryFor] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [ibFilter, setIbFilter] = useState('');
  const [brokerFilter, setBrokerFilter] = useState('');
  const [brokers, setBrokers] = useState([]);
  const [profileFor, setProfileFor] = useState(null);
  const { run } = useApiAction();

  useEffect(() => {
    if (canListIbs) dispatch(fetchAdminIbs({ pageSize: 100 }));
  }, [dispatch, canListIbs]);

  const canListBrokers = hasPermission(DATA_PERMISSIONS.BROKER_LIST);
  useEffect(() => {
    if (!canListBrokers) return;
    run('get', `${API_ROUTES.IB_BROKERS}?active=false&pageSize=100`)
      .then((data) => setBrokers(Array.isArray(data) ? data : data?.rows || []))
      .catch(() => setBrokers([]));
  }, [canListBrokers, run]);

  const fetchBound = useCallback(
    (params = {}) => {
      const extra = ibFilter === 'none' ? { unassigned: 'true' } : ibFilter ? { ib_user_uuid: ibFilter } : {};
      if (brokerFilter) extra.broker_uuid = brokerFilter;
      return fetchClients({ ...extra, ...params });
    },
    [ibFilter, brokerFilter]
  );
  const reload = useCallback(() => dispatch(fetchBound({})), [dispatch, fetchBound]);

  const act = async (method, url, body, successKey) => {
    try {
      await run(method, url, body);
      dispatch(triggerSuccessNotification(successKey));
      reload();
      return true;
    } catch (err) {
      dispatch(triggerErrorNotification(err?.message || 'common.error'));
      return false;
    }
  };

  const columns = useMemo(() => {
    const [identity, status, ...rest] = DEFAULT_COLUMNS;
    const ibByUser = new Map(ibs.map((ib) => [ib.user_uuid, ibLabel(ib)]));
    const ibColumn = {
      key: 'assigned_ib_user_uuid',
      labelKey: 'clients.col.ib',
      render: (row) =>
        row.ib_nickname || ibByUser.get(row.assigned_ib_user_uuid) ||
        <span className="directory-row__secondary">{resolveCopy('clients.history.noIb')}</span>,
    };
    const loginColumn = {
      key: 'has_login',
      labelKey: 'clients.col.login',
      render: (row) =>
        row.has_login === false ? (
          <span className="directory-pill">{resolveCopy('clients.noLogin')}</span>
        ) : (
          <span className="directory-row__secondary">{resolveCopy('clients.hasLogin')}</span>
        ),
    };
    return [identity, ...(canListIbs ? [ibColumn] : []), loginColumn, status, ...rest];
  }, [canListIbs, ibs]);

  const actions = [
    {
      label: 'clients.action.invite',
      permission: DATA_PERMISSIONS.CLIENT_CREATE,
      show: (row) => row.has_login === false,
      onClick: (row) => setInviteFor(row),
    },
    ...(canListIbs
      ? [{
          label: 'clients.action.reassign',
          permission: DATA_PERMISSIONS.CLIENT_REASSIGN_IB,
          onClick: (row) => {
            setReassignClient(row);
            setReassignOpen(true);
          },
        }]
      : []),
    {
      label: 'clients.action.unlink', danger: true,
      permission: DATA_PERMISSIONS.CLIENT_REASSIGN_IB,
      show: (row) => Boolean(row.assigned_ib_user_uuid),
      onClick: (row) =>
        setConfirm({
          title: 'clients.action.unlink',
          message: resolveCopy('clients.confirm.unlink', { name: row.name || '' }),
          danger: true,
          run: () => act('post', clientPath(row, 'unlink-ib'), {}, 'clients.done.unlinked'),
        }),
    },
    {
      label: 'clients.action.suspend', danger: true,
      permission: DATA_PERMISSIONS.CLIENT_STATUS,
      show: (row) => row.account_status !== ACCOUNT_STATUS.SUSPENDED,
      onClick: (row) =>
        setConfirm({
          title: 'clients.action.suspend',
          message: resolveCopy('clients.confirm.suspend', { name: row.name || '' }),
          danger: true,
          run: () => act('patch', clientPath(row, 'status'), { account_status: ACCOUNT_STATUS.SUSPENDED }, 'clients.done.suspended'),
        }),
    },
    {
      label: 'clients.action.restore',
      permission: DATA_PERMISSIONS.CLIENT_STATUS,
      show: (row) => row.account_status === ACCOUNT_STATUS.SUSPENDED,
      onClick: (row) => act('patch', clientPath(row, 'status'), { account_status: ACCOUNT_STATUS.ACTIVE }, 'clients.done.restored'),
    },
    {
      label: 'clients.action.history',
      permission: DATA_PERMISSIONS.CLIENT_LIST,
      onClick: (row) => setHistoryFor(row),
    },
    {
      label: 'clients.action.delete', danger: true,
      permission: DATA_PERMISSIONS.USER_DELETE,
      onClick: (row) =>
        setConfirm({
          title: 'clients.action.delete',
          message: resolveCopy('clients.confirm.delete', { name: row.name || row.email || '' }),
          danger: true,
          confirmLabel: 'common.delete',
          run: async () => {
            const deleted = await act('delete', `${API_ROUTES.ADMIN_CLIENTS}/${encodeURIComponent(row.user_uuid)}`, undefined, 'clients.done.deleted');
            if (deleted && profileFor?.user_uuid === row.user_uuid) setProfileFor(null);
          },
        }),
    },
  ];

  const ibOptions = [
    { value: 'none', labelKey: 'clients.history.noIb' },
    ...ibs.map((ib) => ({ value: ib.user_uuid, label: ibLabel(ib) })),
  ];

  return (
    <>
      <ResourceListPage
        titleKey="nav.clients"
        subtitle="clients.subtitle"
        sliceKey="clients"
        fetchAction={fetchBound}
        columns={columns}
        actions={actions}
        filters={STATUS_FILTERS}
        serverFilterParams={serverFilterParams}
        countEndpoint={API_ROUTES.ADMIN_CLIENTS}
        countParams={{
          ...(ibFilter === 'none' ? { unassigned: 'true' } : ibFilter ? { ib_user_uuid: ibFilter } : {}),
          ...(brokerFilter ? { broker_uuid: brokerFilter } : {}),
        }}
        emptyMessage="clients.empty"
        onRowClick={(row) => setProfileFor(row)}
        secondaryAction={
          <span className="directory-actions-inline">
            {canListIbs ? (
              <SelectField
                name="ibFilter"
                aria-label={resolveCopy('clients.filter.byIb')}
                value={ibFilter}
                onChange={(e) => setIbFilter(e.target.value)}
                placeholder="clients.filter.anyIb"
                options={ibOptions}
              />
            ) : null}
            {canListBrokers && brokers.length ? (
              <SelectField
                name="brokerFilter"
                aria-label={resolveCopy('clients.filter.byBroker')}
                value={brokerFilter}
                onChange={(e) => setBrokerFilter(e.target.value)}
                placeholder="clients.filter.anyBroker"
                options={brokers.map((b) => ({
                  value: b.uuid,
                  label: b.owner_ib_nickname ? `${b.name} · ${b.owner_ib_nickname}` : b.name,
                }))}
              />
            ) : null}
            {canListIbs ? (
              <Can permission={DATA_PERMISSIONS.CLIENT_REASSIGN_IB}>
                <button type="button" className="btn btn-secondary btn-sm"
                  onClick={() => { setReassignClient(null); setReassignOpen(true); }}
                  disabled={!clients.length || !ibs.length}>
                  {resolveCopy('clients.reassignIb')}
                </button>
              </Can>
            ) : null}
            <Can permission={DATA_PERMISSIONS.CLIENT_CREATE}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
                {resolveCopy('clients.create.open')}
              </button>
            </Can>
          </span>
        }
      />
      {reassignOpen ? (
        <ReassignIbModal
          open
          initialClient={reassignClient}
          onClose={() => setReassignOpen(false)}
          onDone={reload}
        />
      ) : null}
      <CreateClientModal open={createOpen} ibs={ibs} onClose={() => setCreateOpen(false)} onCreated={reload} />
      <InviteRecordModal client={inviteFor} onClose={() => setInviteFor(null)} onDone={reload} />
      <ClientHistoryModal client={historyFor} onClose={() => setHistoryFor(null)} />
      <ClientProfileModal client={profileFor} onClose={() => setProfileFor(null)} />
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title}
        message={confirm?.message}
        danger={confirm?.danger}
        confirmLabel={confirm?.confirmLabel || 'common.confirm'}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          const pending = confirm;
          setConfirm(null);
          await pending?.run();
        }}
      />
    </>
  );
}

export default ClientsPage;
