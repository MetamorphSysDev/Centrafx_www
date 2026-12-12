import { useCallback, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import ResourceListPage from '@/components/pages/ResourceListPage';
import Can from '@/components/guards/Can';
import Button from '@/components/common/Button';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import Modal from '@/components/common/Modal';
import CopyField from '@/components/clients/CopyField';
import { SelectField } from '@/components/forms';
import CreateInvitationModal from '@/components/admin/CreateInvitationModal';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { fetchInvitations } from '@/store/features/invitations/invitationsSlice';
import { triggerErrorNotification, triggerSuccessNotification } from '@/store/features/notificationsSlice';
import { resolveCopy } from '@/utils/helpers/copy';
import { INVITATION_COLUMNS } from './invitationColumns';

const STATUS_FILTERS = [
  { id: 'all', labelKey: 'clients.filter.all' },
  // "pending" and "expired" are split in the browser by expiry date, so the server has no exact count
  { id: 'pending', labelKey: 'status.pending', noCount: true },
  { id: 'accepted', labelKey: 'status.accepted' },
  { id: 'revoked', labelKey: 'status.revoked' },
  { id: 'expired', labelKey: 'status.expired', noCount: true },
];

const ROLE_OPTIONS = ['client', 'ib', 'staff', 'signal_provider', 'admin'].map((role) => ({
  value: role,
  labelKey: `users.role.${role}`,
}));

const isOpen = (row) => row.status === 'pending' && (!row.expires_at || new Date(row.expires_at) > new Date());

function InvitationsPage() {
  const dispatch = useDispatch();
  const [createOpen, setCreateOpen] = useState(false);
  const [role, setRole] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [newLink, setNewLink] = useState(null);
  const { run } = useApiAction();

  const fetchBound = useCallback(
    (params = {}) => fetchInvitations({ ...(role ? { invite_role: role } : {}), ...params }),
    [role]
  );
  const reload = useCallback(() => dispatch(fetchBound({})), [dispatch, fetchBound]);

  const resend = useCallback(async (row) => {
    try {
      const data = await run('post', `${API_ROUTES.ADMIN_INVITATIONS}/${encodeURIComponent(row.uuid)}/resend`);
      setNewLink(data);
      reload();
    } catch (err) {
      dispatch(triggerErrorNotification(err?.message || 'common.error'));
    }
  }, [run, reload, dispatch]);

  const revoke = useCallback(async (row) => {
    try {
      await run('post', `${API_ROUTES.ADMIN_INVITATIONS}/${encodeURIComponent(row.uuid)}/revoke`);
      dispatch(triggerSuccessNotification('invitations.done.revoked'));
      reload();
    } catch (err) {
      dispatch(triggerErrorNotification(err?.message || 'common.error'));
    }
  }, [run, reload, dispatch]);

  const actions = useMemo(
    () => [
      { label: 'invitations.action.resend', permission: DATA_PERMISSIONS.INVITATION_CREATE, show: isOpen, onClick: resend },
      {
        label: 'invitations.action.revoke', danger: true,
        permission: DATA_PERMISSIONS.INVITATION_REVOKE,
        show: (row) => row.status === 'pending',
        onClick: (row) => setConfirm(row),
      },
    ],
    [resend, revoke]
  );

  const serverFilterParams = useCallback((filter) => {
    if (filter === 'all') return {};
    if (filter === 'expired' || filter === 'pending') return { status: 'pending' };
    return { status: filter };
  }, []);

  return (
    <>
      <ResourceListPage
        titleKey="nav.invitations"
        subtitle="invitations.subtitle"
        sliceKey="invitations"
        fetchAction={fetchBound}
        columns={INVITATION_COLUMNS}
        actions={actions}
        filters={STATUS_FILTERS}
        serverFilterParams={serverFilterParams}
        countEndpoint={API_ROUTES.ADMIN_INVITATIONS}
        countParams={role ? { invite_role: role } : {}}
        filterItem={(row, filter) => {
          if (filter === 'pending') return isOpen(row);
          if (filter === 'expired') return row.status === 'pending' && !isOpen(row);
          return true;
        }}
        emptyMessage="invitations.empty"
        emptyDescription="invitations.emptyBody"
        secondaryAction={
          <span className="directory-actions-inline">
            <SelectField
              name="roleFilter"
              aria-label={resolveCopy('invitations.create.role')}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="invitations.filter.anyRole"
              options={ROLE_OPTIONS}
            />
            <Can permission={DATA_PERMISSIONS.INVITATION_CREATE}>
              <Button variant="primary" onClick={() => setCreateOpen(true)}>invitations.create.open</Button>
            </Can>
          </span>
        }
      />
      <CreateInvitationModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={reload} />
      <ConfirmDialog
        open={Boolean(confirm)}
        title="invitations.action.revoke"
        message={confirm ? resolveCopy('invitations.confirm.revoke', { email: confirm.email }) : ''}
        confirmLabel="invitations.action.revoke"
        danger
        onCancel={() => setConfirm(null)}
        onConfirm={() => { const row = confirm; setConfirm(null); revoke(row); }}
      />
      {newLink ? (
        <Modal open title="invitations.resent.title" onClose={() => setNewLink(null)}
          footer={<Button variant="primary" onClick={() => setNewLink(null)}>common.close</Button>}>
          <div className="stack">
            <p>{resolveCopy(newLink.email_sent ? 'invitations.create.sent' : 'invitations.create.notSent', { email: newLink.email })}</p>
            <CopyField label={resolveCopy('invitations.create.link')} value={newLink.register_url} />
          </div>
        </Modal>
      ) : null}
    </>
  );
}

export default InvitationsPage;
