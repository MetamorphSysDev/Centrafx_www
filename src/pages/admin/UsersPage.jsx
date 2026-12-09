import { generatePath, useNavigate } from 'react-router-dom';
import ResourceListPage from '@/components/pages/ResourceListPage';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { ROUTES } from '@/app/constants/app-constants';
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

const USER_FILTERS = [
  { id: 'all', labelKey: 'users.filter.all' },
  { id: 'active', labelKey: 'users.filter.active' },
  { id: 'pending', labelKey: 'users.filter.pending' },
];

function userKpis(items, total) {
  const active = items.filter((row) => String(row.status).toLowerCase() === 'active').length;
  const pending = items.filter((row) => String(row.status).toLowerCase() === 'pending').length;
  const kpis = [
    { labelKey: 'users.kpi.total', value: total || items.length },
    { labelKey: 'users.kpi.active', value: active },
  ];
  return pending ? [...kpis, { labelKey: 'users.filter.pending', value: pending }] : kpis;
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
      searchKeys={['name', 'email', 'role', 'status']}
      onRowClick={openUser}
      getKpis={userKpis}
      filters={USER_FILTERS}
      filterItem={(row, filter) => {
        if (filter === 'all') return true;
        return String(row.status || '').toLowerCase() === filter;
      }}
    />
  );
}

export default UsersPage;
