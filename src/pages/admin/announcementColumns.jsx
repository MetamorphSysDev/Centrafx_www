import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function audienceLabel(audience) {
  const key = String(audience || 'all').toLowerCase();
  const copyKey = `announcements.audience.${key}`;
  const label = resolveCopy(copyKey);
  return label === copyKey ? key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : label;
}

export const ANNOUNCEMENT_COLUMNS = [
  {
    key: 'title',
    labelKey: 'announcements.col.title',
    kind: 'identity',
    getTitle: (row) => row.title || resolveCopy('common.notAvailable'),
    getSecondary: (row) => row.body || null,
  },
  {
    key: 'audience',
    labelKey: 'announcements.col.audience',
    pill: true,
    render: (row) => audienceLabel(row.audience),
  },
  {
    key: 'isPinned',
    labelKey: 'announcements.col.pinned',
    render: (row) =>
      row.is_pinned ?? row.isPinned ? (
        <span className="directory-pill">{resolveCopy('announcements.pinned')}</span>
      ) : (
        <span className="directory-row__secondary">{resolveCopy('announcements.notPinned')}</span>
      ),
  },
  {
    key: 'publishedAt',
    labelKey: 'announcements.col.published',
    mono: true,
    align: 'end',
    render: (row) => {
      const published = row.published_at ?? row.publishedAt;
      return published ? formatDateTime(published) : resolveCopy('announcements.notPublished');
    },
  },
];

export const ANNOUNCEMENT_SEARCH_KEYS = ['title', 'body', 'audience'];
