import { generatePath, useNavigate } from 'react-router-dom';
import ResourceListPage from '@/components/pages/ResourceListPage';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { ACCOUNT_STATUS, API_ROUTES, ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { fetchUsers } from '@/store/features/users/usersSlice';

function roleLabel(role) {
  const key = String(role || '').trim().toLowerCase();
  if (!key) return resolveCopy('common.notAvailable');
  const copyKey = `users.role.${key}`;
  const label = resolveCopy(copyKey);
  return label === copyKey ? key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : label;
}

const USER_COLUMNS = [
  {
    key: 'name',
    labelKey: 'table.name',
    kind: 'identity',
    secondaryKey: 'email',
  },
  {
    key: 'role',
    labelKey: 'table.role',
    render: (row) => roleLabel(row.role),
  },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => <StatusBadge status={row.status || 'pending'} />,
  },
  {
    key: 'createdAt',
    labelKey: 'table.createdAt',
    mono: true,
    align: 'end',
    render: (row) => (row.createdAt ? formatDateTime(row.createdAt) : resolveCopy('common.notAvailable')),
  },
];

// Filters run on the server, so they hold at any size (they used to filter only the loaded page).
const USER_FILTERS = [
  { id: 'all', labelKey: 'users.filter.all' },
  { id: ACCOUNT_STATUS.ACTIVE, labelKey: 'status.active' },
  { id: ACCOUNT_STATUS.PENDING_VERIFICATION, labelKey: 'status.pending_verification' },
  { id: ACCOUNT_STATUS.SUSPENDED, labelKey: 'status.suspended' },
];

function userFilterParams(filter) {
  return filter === 'all' ? {} : { account_status: filter };
}

function UsersPage() {
  const navigate = useNavigate();

  const openUser = (row) => {
    navigate(generatePath(ROUTES.ADMIN_USER_DETAIL, { uuid: row.id }));
  };

  return (
    <ResourceListPage
      titleKey="users.title"
      subtitle="users.subtitleAll"
      sliceKey="users"
      fetchAction={fetchUsers}
      columns={USER_COLUMNS}
      emptyMessage="users.empty"
      createPath={ROUTES.ADMIN_USERS_NEW}
      createLabelKey="users.create"
      createPermission={DATA_PERMISSIONS.USER_CREATE}
      searchPlaceholder="users.searchPlaceholder"
      onRowClick={openUser}
      filters={USER_FILTERS}
      serverFilterParams={userFilterParams}
      countEndpoint={API_ROUTES.ADMIN_USERS}
    />
  );
}

export default UsersPage;
