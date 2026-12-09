import StatusBadge from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const personName = (row) => [row.first_name, row.last_name].filter(Boolean).join(' ');

const displayStatus = (row) => {
  const expires = row.expires_at ?? row.expiresAt;
  if (row.status === 'pending' && expires && new Date(expires) <= new Date()) return 'expired';
  return row.status;
};

export const INVITATION_COLUMNS = [
  {
    key: 'email',
    labelKey: 'invitations.col.invitee',
    kind: 'identity',
    getTitle: (row) => personName(row) || row.email || resolveCopy('common.notAvailable'),
    getSecondary: (row) => (personName(row) ? row.email : null),
  },
  {
    key: 'invite_role',
    labelKey: 'invitations.col.role',
    render: (row) => {
      const role = String(row.invite_role || '').toLowerCase();
      return role ? resolveCopy(`users.role.${role}`) : resolveCopy('common.notAvailable');
    },
  },
  {
    key: 'ib_nickname',
    labelKey: 'invitations.col.ib',
    render: (row) => row.ib_nickname || row.ib_name || '—',
  },
  {
    key: 'invited_by_name',
    labelKey: 'invitations.col.invitedBy',
    render: (row) => row.invited_by_name || '—',
  },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => {
      const status = displayStatus(row);
      return status ? <StatusBadge status={status} /> : resolveCopy('common.notAvailable');
    },
  },
  {
    key: 'expiresAt',
    labelKey: 'invitations.col.expires',
    mono: true,
    align: 'end',
    render: (row) => {
      if (row.accepted_at) return resolveCopy('invitations.acceptedOn', { date: formatDate(row.accepted_at) });
      const expires = row.expires_at ?? row.expiresAt;
      return expires ? formatDate(expires) : resolveCopy('common.notAvailable');
    },
  },
];
