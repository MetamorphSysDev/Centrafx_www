import { useCallback, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import ResourceListPage from '@/components/pages/ResourceListPage';
import StatusBadge from '@/components/common/StatusBadge';
import { fetchBrokers } from '@/store/features/brokers/brokersSlice';
import {
  triggerErrorNotification,
  triggerSuccessNotification,
} from '@/store/features/notificationsSlice';
import { resolveCopy } from '@/utils/helpers/copy';

function safeHttpUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

function BrokersPage() {
  const dispatch = useDispatch();

  const copyLink = useCallback(
    async (url) => {
      try {
        await navigator.clipboard.writeText(url);
        dispatch(triggerSuccessNotification('common.linkCopied'));
      } catch {
        dispatch(triggerErrorNotification('common.copyFailed'));
      }
    },
    [dispatch]
  );

  const columns = useMemo(
    () => [
      {
        key: 'name',
        labelKey: 'table.name',
        kind: 'identity',
        secondaryKey: 'slug',
      },
      {
        key: 'website_url',
        labelKey: 'brokers.col.link',
        wide: true,
        render: (row) => {
          const url = safeHttpUrl(row.website_url);
          if (!url) return <span className="directory-row__secondary">{resolveCopy('brokers.noLink')}</span>;
          return (
            <span className="directory-link">
              <a className="directory-link__url" href={url} target="_blank" rel="noopener noreferrer">
                {url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
              </a>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  copyLink(url);
                }}
              >
                {resolveCopy('common.copyLink')}
              </button>
            </span>
          );
        },
      },
      {
        key: 'status',
        labelKey: 'table.status',
        align: 'end',
        render: (row) => <StatusBadge status={row.status || 'inactive'} />,
      },
    ],
    [copyLink]
  );

  return (
    <ResourceListPage
      titleKey="nav.brokers"
      subtitle="brokers.subtitle"
      sliceKey="brokers"
      fetchAction={fetchBrokers}
      columns={columns}
      searchKeys={['name', 'slug', 'website_url']}
      emptyMessage="brokers.empty"
    />
  );
}

export default BrokersPage;
