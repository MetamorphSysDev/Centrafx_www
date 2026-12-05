import { generatePath, useNavigate } from 'react-router-dom';
import ResourceListPage from '@/components/pages/ResourceListPage';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime } from '@/utils/helpers/date';
import { ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { fetchUsers } from '@/store/features/users/usersSlice';

const USER_COLUMNS = [
  { key: 'name', labelKey: 'table.name' },
  { key: 'email', labelKey: 'table.email' },
  { key: 'role', labelKey: 'table.role' },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => <StatusBadge status={row.status || 'pending'} />,
  },
  {
    key: 'createdAt',
    labelKey: 'table.createdAt',
    render: (row) => formatDateTime(row.createdAt),
  },
];

function UsersPage() {
  const navigate = useNavigate();

  return (
    <ResourceListPage
      titleKey="users.title"
      subtitle="Staff and admin accounts."
      sliceKey="users"
      fetchAction={fetchUsers}
      columns={USER_COLUMNS}
      emptyMessage="users.empty"
      createPath={ROUTES.ADMIN_USERS_NEW}
      createLabelKey="users.create"
      createPermission={DATA_PERMISSIONS.USER_CREATE}
      onRowClick={(row) =>
        navigate(generatePath(ROUTES.ADMIN_USER_DETAIL, { uuid: row.id }))
      }
    />
  );
}

export default UsersPage;