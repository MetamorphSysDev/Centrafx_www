import ResourceListPage from '@/components/pages/ResourceListPage';
import StatusBadge from '@/components/common/StatusBadge';
import { formatRelativeTime } from '@/utils/helpers/date';
import { fetchSupport } from '@/store/features/support/supportSlice';

const COLUMNS = [
  {
    key: 'id',
    labelKey: 'support.ticket',
    render: (row) => (
      <span className="mono">#{String(row.number || row.id || row.uuid || '').slice(0, 8)}</span>
    ),
  },
  {
    key: 'from',
    labelKey: 'support.from',
    render: (row) => row.requesterName || row.from || row.requester?.name || row.requesterEmail || '—',
  },
  { key: 'subject', labelKey: 'support.subject' },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => <StatusBadge status={row.status || 'open'} />,
  },
  {
    key: 'updatedAt',
    labelKey: 'support.updated',
    render: (row) => formatRelativeTime(row.updatedAt || row.createdAt),
  },
];

function SupportInboxPage() {
  return (
    <ResourceListPage
      titleKey="nav.supportInbox"
      subtitle="Open requests from clients and IBs."
      sliceKey="support"
      fetchAction={fetchSupport}
      columns={COLUMNS}
      emptyMessage="common.noRecords"
    />
  );
}

export default SupportInboxPage;
