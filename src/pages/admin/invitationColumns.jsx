import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

export const INVITATION_COLUMNS = [
  {
    key: 'email',
    labelKey: 'invitations.col.email',
    kind: 'identity',
    getTitle: (row) => row.email || resolveCopy('common.notAvailable'),
    getSecondary: (row) => {
      const role = String(row.invite_role || '').toLowerCase();
      return role ? resolveCopy(`users.role.${role}`) : null;
    },
  },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => (row.status ? <StatusBadge status={row.status} /> : resolveCopy('common.notAvailable')),
  },
  {
    key: 'expiresAt',
    labelKey: 'invitations.col.expires',
    mono: true,
    align: 'end',
    render: (row) => {
      const expires = row.expires_at ?? row.expiresAt;
      return expires ? formatDateTime(expires) : resolveCopy('common.notAvailable');
    },
  },
];
