import { generatePath, useNavigate } from 'react-router-dom';
import ResourceListPage from '@/components/pages/ResourceListPage';
import { resolveCopy } from '@/utils/helpers/copy';
import { ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { fetchRoles } from '@/store/features/roles/rolesSlice';
import { roleDescriptionLabel, roleNameLabel } from '@/utils/helpers/permissions';

function countLabel(count, oneKey, manyKey) {
  const value = Number(count) || 0;
  return value === 1 ? resolveCopy(oneKey) : resolveCopy(manyKey, { count: value });
}

const ROLE_COLUMNS = [
  {
    key: 'name',
    labelKey: 'roles.col.role',
    kind: 'identity',
    getTitle: (row) => roleNameLabel(row.name),
  },
  {
    key: 'description',
    labelKey: 'roles.col.description',
    muted: true,
    wide: true,
    render: (row) => roleDescriptionLabel(row.name, row.description),
  },
  {
    key: 'permissionCount',
    labelKey: 'roles.col.permissions',
    pill: true,
    render: (row) => countLabel(row.permissionCount, 'roles.permissionCountOne', 'roles.permissionCountMany'),
  },
  {
    key: 'userCount',
    labelKey: 'roles.col.users',
    pill: true,
    render: (row) => countLabel(row.userCount, 'roles.userCountOne', 'roles.userCountMany'),
  },
];

const ROLE_FILTERS = [
  { id: 'all', labelKey: 'roles.filter.all' },
  { id: 'system', labelKey: 'roles.filter.system' },
  { id: 'custom', labelKey: 'roles.filter.custom' },
];

function RolesPage() {
  const navigate = useNavigate();

  const openRole = (row) => {
    navigate(generatePath(ROUTES.ADMIN_ROLE_DETAIL, { uuid: row.id }));
  };

  return (
    <ResourceListPage
      titleKey="roles.title"
      subtitle="roles.subtitleBundles"
      sliceKey="roles"
      fetchAction={fetchRoles}
      columns={ROLE_COLUMNS}
      hideMark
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
      filters={ROLE_FILTERS}
      filterItem={(row, filter) => {
        if (filter === 'system') return Boolean(row.isSystem);
        if (filter === 'custom') return !row.isSystem;
        return true;
      }}
      actions={[
        {
          labelKey: 'roles.permissions',
          permission: DATA_PERMISSIONS.ROLE_EDIT,
          onClick: openRole,
        },
      ]}
    />
  );
}

export default RolesPage;
