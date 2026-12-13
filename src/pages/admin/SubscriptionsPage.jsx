import { planLabel } from '@/utils/helpers/permissions';
import ResourceListPage from '@/components/pages/ResourceListPage';
import StatusBadge from '@/components/common/StatusBadge';
import { fetchSubscriptions } from '@/store/features/subscriptions/subscriptionsSlice';
import { formatDate } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const COLUMNS = [
  {
    key: 'name',
    labelKey: 'table.name',
    kind: 'identity',
    getTitle: (row) => row.nickname || [row.first_name, row.last_name].filter(Boolean).join(' ') || row.email,
    getSecondary: (row) => {
      const person = [row.first_name, row.last_name].filter(Boolean).join(' ');
      return [row.nickname ? person : null, row.email].filter(Boolean).join(' · ');
    },
  },
  { key: 'plan_code', labelKey: 'subscriptions.col.plan', render: (row) => planLabel(row.plan_code) },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => {
      const expired = row.status === 'active' && row.ends_at && new Date(row.ends_at) <= new Date();
      return <StatusBadge status={expired ? 'expired' : row.status} />;
    },
  },
  { key: 'starts_at', labelKey: 'subscriptions.col.starts', mono: true, render: (row) => (row.starts_at ? formatDate(row.starts_at) : '—') },
  {
    key: 'ends_at',
    labelKey: 'subscriptions.col.ends',
    mono: true,
    align: 'end',
    render: (row) => (row.ends_at ? formatDate(row.ends_at) : resolveCopy('common.notAvailable')),
  },
];

function SubscriptionsPage() {
  return (
    <ResourceListPage
      titleKey="nav.subscriptions"
      subtitle="subscriptions.subtitle"
      sliceKey="subscriptions"
      fetchAction={fetchSubscriptions}
      columns={COLUMNS}
      searchKeys={['nickname', 'first_name', 'last_name', 'email', 'plan_code']}
      emptyMessage="subscriptions.empty"
      emptyDescription="subscriptions.emptyBody"
    />
  );
}

export default SubscriptionsPage;
