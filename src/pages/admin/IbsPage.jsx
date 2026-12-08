import ResourceListPage, { DEFAULT_COLUMNS } from '@/components/pages/ResourceListPage';
import { fetchAdminIbs } from '@/store/features/adminIbs/adminIbsSlice';

const [IDENTITY, ...REST] = DEFAULT_COLUMNS;

const IB_COLUMNS = [
  {
    ...IDENTITY,
    getTitle: (row) => row.nickname || row.name,
    getSecondary: (row) => {
      const person = [row.first_name, row.last_name].filter(Boolean).join(' ');
      return [person, row.email].filter(Boolean).join(' · ');
    },
  },
  { key: 'ib_code', labelKey: 'ibs.col.code', mono: true },
  ...REST,
];

function IbsPage() {
  return (
    <ResourceListPage
      titleKey="nav.ibs"
      subtitle="ibs.subtitle"
      sliceKey="adminIbs"
      fetchAction={fetchAdminIbs}
      columns={IB_COLUMNS}
      searchKeys={['nickname', 'name', 'email', 'ib_code']}
      emptyMessage="ibs.empty"
    />
  );
}

export default IbsPage;
