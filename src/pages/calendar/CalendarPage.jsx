import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/tables/DataTable';
import { fetchCalendar } from '@/store/features/calendar/calendarSlice';
import { formatDateTime } from '@/utils/helpers/date';

const COLUMNS = [
  { key: 'title', labelKey: 'calendar.event' },
  { key: 'currency', labelKey: 'calendar.currency' },
  { key: 'impact', labelKey: 'calendar.impact' },
  {
    key: 'startsAt',
    labelKey: 'calendar.startsAt',
    render: (row) => formatDateTime(row.startsAt),
  },
];

function CalendarPage() {
  const dispatch = useDispatch();
  const calendar = useSelector((state) => state.calendar);

  useEffect(() => {
    dispatch(fetchCalendar({}));
  }, [dispatch]);

  return (
    <div className="page page--list">
      <PageHeader title="calendar.title" subtitle="calendar.subtitle" />
      <section className="page__section card">
        <DataTable
          columns={COLUMNS}
          data={calendar.items}
          loading={calendar.loading}
          emptyMessage="calendar.empty"
          mobileCardTitle="title"
        />
      </section>
    </div>
  );
}

export default CalendarPage;
