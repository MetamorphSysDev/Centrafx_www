import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/tables/DataTable';
import { fetchSystemNotifications } from '@/store/features/systemNotifications/systemNotificationsSlice';
import { formatDateTime } from '@/utils/helpers/date';

function NotificationsPage() {
  const dispatch = useDispatch();
  const slice = useSelector((state) => state.systemNotifications);

  useEffect(() => {
    dispatch(fetchSystemNotifications({}));
  }, [dispatch]);

  const columns = [
    { key: 'title', labelKey: 'main.announcements' },
    { key: 'body', labelKey: 'support.placeholder' },
    {
      key: 'createdAt',
      labelKey: 'common.save',
      render: (row) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <div className="page">
      <PageHeader title="nav.notifications" />
      <section className="page__section card">
        <DataTable columns={columns} data={slice.items} loading={slice.loading} mobileCardTitle="title" />
      </section>
    </div>
  );
}

export default NotificationsPage;