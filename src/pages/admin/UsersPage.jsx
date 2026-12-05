import { generatePath, useNavigate } from 'react-router-dom';
import ResourceListPage from '@/components/pages/ResourceListPage';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/helpers/date';
import { ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { fetchUsers } from '@/store/features/users/usersSlice';

const USER_COLUMNS = [
  {
    key: 'name',
    labelKey: 'table.name',
    kind: 'identity',
    secondaryKey: 'email',
    markKey: 'role',
  },
  {
    key: 'role',
    labelKey: 'table.role',
    muted: true,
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
    width: '8rem',
    render: (row) => formatDate(row.createdAt),
  },
];

function UsersPage() {
  const navigate = useNavigate();

  const openUser = (row) => {
    navigate(generatePath(ROUTES.ADMIN_USER_DETAIL, { uuid: row.id }));
  };

  return (
    <ResourceListPage
      titleKey="users.title"
      subtitle="users.subtitle"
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
      getKpis={(items, total) => {
        const active = items.filter((row) => String(row.status).toLowerCase() === 'active').length;
        return [
          { labelKey: 'users.kpi.total', value: total || items.length },
          { labelKey: 'users.kpi.active', value: active },
          { labelKey: 'users.kpi.other', value: Math.max((total || items.length) - active, 0) },
        ];
      }}
      filters={[
        { id: 'all', labelKey: 'users.filter.all' },
        { id: 'active', labelKey: 'users.filter.active' },
        { id: 'pending', labelKey: 'users.filter.pending' },
      ]}
      filterItem={(row, filter) => {
        if (filter === 'all') return true;
        return String(row.status || '').toLowerCase() === filter;
      }}
      actions={[
        {
          labelKey: 'common.edit',
          permission: DATA_PERMISSIONS.USER_EDIT,
          variant: 'primary',
          onClick: openUser,
        },
      ]}
    />
  );
}

export default UsersPage;
