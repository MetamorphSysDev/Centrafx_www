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
      const ticket = String(row.uuid || '').slice(0, 8);
      const from = row.requester_name || null;
      return [ticket ? `#${ticket}` : null, from].filter(Boolean).join(' · ');
    },
  },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => <StatusBadge status={row.status || 'open'} />,
  },
  {
    key: 'updated_at',
    labelKey: 'support.updated',
    mono: true,
    align: 'end',
    render: (row) => formatRelativeTime(row.updated_at),
  },
];

export const SUPPORT_SEARCH_KEYS = ['subject', 'requester_name', 'requester_email', 'status'];
