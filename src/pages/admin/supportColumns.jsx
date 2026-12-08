import StatusBadge from '@/components/common/StatusBadge';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

export const SUPPORT_COLUMNS = [
  {
    key: 'subject',
    labelKey: 'support.subject',
    kind: 'identity',
    getTitle: (row) => row.subject || resolveCopy('common.notAvailable'),
    getSecondary: (row) => {
      const ticket = String(row.number || row.id || row.uuid || '').slice(0, 8);
      const from = row.requesterName || row.from || row.requester?.name || row.requesterEmail;
      return [ticket ? `#${ticket}` : null, from].filter(Boolean).join(' · ');
    },
  },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => <StatusBadge status={row.status || 'open'} />,
  },
  {
    key: 'updatedAt',
    labelKey: 'support.updated',
    mono: true,
    align: 'end',
    render: (row) => formatRelativeTime(row.updatedAt || row.updated_at || row.createdAt),
  },
];

export const SUPPORT_SEARCH_KEYS = ['subject', 'requesterName', 'requesterEmail', 'status'];
