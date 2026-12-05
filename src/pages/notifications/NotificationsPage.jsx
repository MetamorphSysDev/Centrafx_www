import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import Alert from '@/components/common/Alert';
import DataTable from '@/components/tables/DataTable';
import {
  fetchSystemNotifications,
  markNotificationRead,
  clearSystemNotificationsError,
} from '@/store/features/systemNotifications/systemNotificationsSlice';
import { formatDateTime } from '@/utils/helpers/date';

function NotificationsPage() {
  const dispatch = useDispatch();
  const slice = useSelector((state) => state.systemNotifications);

  useEffect(() => {
    dispatch(fetchSystemNotifications({}));
    return () => {
      dispatch(clearSystemNotificationsError());
    };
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
    if (!row.read && row.id) {
      dispatch(markNotificationRead(row.id));
    }
  };

  return (
    <div className="page page--list">
      <PageHeader title="notifications.inboxTitle" />
      {slice.error ? <Alert variant="danger">{slice.error}</Alert> : null}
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
    </div>
  );
}

export default NotificationsPage;
