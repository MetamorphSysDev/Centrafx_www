import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/tables/DataTable';
import {
  fetchSystemNotifications,
  markNotificationRead,
} from '@/store/features/systemNotifications/systemNotificationsSlice';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function NotificationsPage() {
  const dispatch = useDispatch();
  const slice = useSelector((state) => state.systemNotifications);

  useEffect(() => {
    dispatch(fetchSystemNotifications({}));
  }, [dispatch]);

  const columns = [
    {
      key: 'imageUrl',
      labelKey: 'notifications.image',
      render: (row) =>
        row.imageUrl ? (
          <img src={row.imageUrl} alt="" className="notification-table-thumb" />
        ) : (
          '—'
        ),
    },
    { key: 'title', labelKey: 'systemNotifications.fields.title' },
    { key: 'body', labelKey: 'notifications.body' },
    {
      key: 'createdAt',
      labelKey: 'notifications.when',
      render: (row) => formatDateTime(row.createdAt),
    },
  ];

  const onRowClick = (row) => {
    if (!row.readAt && row.id) {
      dispatch(markNotificationRead(row.id));
    }
  };

  return (
    <div className="page page--list">
      <PageHeader title="notifications.inboxTitle" />
      <section className="page__section card">
        <DataTable
          columns={columns}
          data={slice.items}
          loading={slice.loading}
          emptyMessage="notifications.empty"
          mobileCardTitle="title"
          onRowClick={onRowClick}
        />
      </section>
      {!slice.loading && slice.items.length === 0 ? (
        <p className="page__muted">{resolveCopy('notifications.empty')}</p>
      ) : null}
    </div>
  );
}

export default NotificationsPage;
