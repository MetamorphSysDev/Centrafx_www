import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import ResourceListPage, { DEFAULT_COLUMNS } from '@/components/pages/ResourceListPage';
import Can from '@/components/guards/Can';
import { usePermission } from '@/hooks/usePermission';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { fetchClients } from '@/store/features/clients/clientsSlice';
import { fetchAdminIbs } from '@/store/features/adminIbs/adminIbsSlice';
import { resolveCopy } from '@/utils/helpers/copy';
import ReassignIbModal, { ibLabel } from './ReassignIbModal';

function ClientsPage() {
  const dispatch = useDispatch();
  const { hasPermission } = usePermission();
  const canListIbs = hasPermission(DATA_PERMISSIONS.IB_LIST);
  const clients = useSelector((state) => state.clients.items || []);
  const ibs = useSelector((state) => state.adminIbs.items || []);
  const [reassignOpen, setReassignOpen] = useState(false);

  useEffect(() => {
    if (canListIbs) dispatch(fetchAdminIbs({}));
  }, [dispatch, canListIbs]);

  const columns = useMemo(() => {
    if (!canListIbs) return DEFAULT_COLUMNS;
    const ibByUser = new Map(ibs.map((ib) => [ib.user_uuid, ibLabel(ib)]));
    const [identity, ...rest] = DEFAULT_COLUMNS;
    return [
      identity,
      {
        key: 'assigned_ib_user_uuid',
        labelKey: 'clients.col.ib',
        render: (row) => ibByUser.get(row.assigned_ib_user_uuid) || resolveCopy('common.notAvailable'),
      },
      ...rest,
    ];
  }, [canListIbs, ibs]);

  return (
    <>
      <ResourceListPage
        titleKey="nav.clients"
        subtitle="clients.subtitle"
        sliceKey="clients"
        fetchAction={fetchClients}
        columns={columns}
        emptyMessage="clients.empty"
        secondaryAction={
          canListIbs ? (
            <Can permission={DATA_PERMISSIONS.CLIENT_REASSIGN_IB}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setReassignOpen(true)}
                disabled={!clients.length || !ibs.length}
              >
                {resolveCopy('clients.reassignIb')}
              </button>
            </Can>
          ) : null
        }
      />
      {reassignOpen ? (
        <ReassignIbModal open onClose={() => setReassignOpen(false)} clients={clients} ibs={ibs} />
      ) : null}
    </>
  );
}

export default ClientsPage;
