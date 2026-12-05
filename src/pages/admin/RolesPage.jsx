import { generatePath, useNavigate } from 'react-router-dom';
import ResourceListPage from '@/components/pages/ResourceListPage';
import { ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { fetchRoles } from '@/store/features/roles/rolesSlice';

const ROLE_COLUMNS = [
  {
    key: 'name',
    labelKey: 'roles.col.role',
    kind: 'identity',
    secondaryKey: 'slug',
    markKey: 'slug',
  },
  {
    key: 'description',
    labelKey: 'roles.col.description',
    muted: true,
  },
  {
    key: 'permissionCount',
    labelKey: 'roles.col.permissions',
    pill: true,
    pillTone: 'accent',
    width: '7.5rem',
    render: (row) => `${row.permissionCount ?? 0} perms`,
  },
  {
    key: 'userCount',
    labelKey: 'roles.col.users',
    pill: true,
    width: '6.5rem',
    render: (row) => `${row.userCount ?? 0} users`,
  },
];

function RolesPage() {
  const navigate = useNavigate();

  const openRole = (row) => {
    navigate(generatePath(ROUTES.ADMIN_ROLE_DETAIL, { uuid: row.id }));
  };

  return (
    <ResourceListPage
      titleKey="roles.title"
      subtitle="roles.subtitle"
      sliceKey="roles"
      fetchAction={fetchRoles}
      columns={ROLE_COLUMNS}
      emptyMessage="roles.empty"
      createPath={ROUTES.ADMIN_ROLES_NEW}
      createLabelKey="roles.create"
      createPermission={DATA_PERMISSIONS.ROLE_CREATE}
      searchPlaceholder="roles.searchPlaceholder"
      searchKeys={['name', 'slug', 'description']}
      onRowClick={openRole}
      getKpis={(items, total) => {
        const system = items.filter((row) => row.isSystem).length;
        return [
          { labelKey: 'roles.kpi.total', value: total || items.length },
          { labelKey: 'roles.kpi.system', value: system },
          { labelKey: 'roles.kpi.custom', value: Math.max((total || items.length) - system, 0) },
        ];
      }}
      filters={[
        { id: 'all', labelKey: 'roles.filter.all' },
        { id: 'system', labelKey: 'roles.filter.system' },
        { id: 'custom', labelKey: 'roles.filter.custom' },
      ]}
      filterItem={(row, filter) => {
        if (filter === 'system') return Boolean(row.isSystem);
        if (filter === 'custom') return !row.isSystem;
        return true;
      }}
      actions={[
        {
          labelKey: 'common.edit',
          permission: DATA_PERMISSIONS.ROLE_EDIT,
          onClick: openRole,
        },
        {
          labelKey: 'roles.permissions',
          variant: 'primary',
          permission: DATA_PERMISSIONS.ROLE_EDIT,
          onClick: openRole,
        },
      ]}
    />
  );
}

export default RolesPage;
