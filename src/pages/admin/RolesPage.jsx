import { generatePath, useNavigate } from 'react-router-dom';
import ResourceListPage from '@/components/pages/ResourceListPage';
import { formatDateTime } from '@/utils/helpers/date';
import { ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { fetchRoles } from '@/store/features/roles/rolesSlice';

const ROLE_COLUMNS = [
  { key: 'name', labelKey: 'table.name' },
  { key: 'description', labelKey: 'table.description' },
  {
    key: 'createdAt',
    labelKey: 'table.createdAt',
    render: (row) => formatDateTime(row.createdAt),
  },
];

function RolesPage() {
  const navigate = useNavigate();

  return (
    <ResourceListPage
      titleKey="roles.title"
      sliceKey="roles"
      fetchAction={fetchRoles}
      columns={ROLE_COLUMNS}
      emptyMessage="roles.empty"
      createPath={ROUTES.ADMIN_ROLES_NEW}
      createLabelKey="roles.create"
      createPermission={DATA_PERMISSIONS.ROLE_CREATE}
      onRowClick={(row) =>
        navigate(generatePath(ROUTES.ADMIN_ROLE_DETAIL, { uuid: row.id }))
      }
    />
  );
}

export default RolesPage;