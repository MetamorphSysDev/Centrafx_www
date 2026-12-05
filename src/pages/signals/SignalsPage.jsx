import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/tables/DataTable';
import StatusBadge from '@/components/common/StatusBadge';
import { fetchSignals } from '@/store/features/signals/signalsSlice';
import { formatDateTime } from '@/utils/helpers/date';
import { formatNumber } from '@/utils/helpers/format';

function SignalsPage() {
  const dispatch = useDispatch();
  const signals = useSelector((state) => state.signals);

  useEffect(() => {
    dispatch(fetchSignals({}));
  }, [dispatch]);

  const columns = [
    { key: 'pair', labelKey: 'signalsDesk.pair' },
    { key: 'direction', labelKey: 'signalsDesk.direction' },
    { key: 'entry', labelKey: 'signalsDesk.entry', render: (row) => formatNumber(row.entry) },
    {
      key: 'status',
      labelKey: 'common.actions',
      render: (row) => <StatusBadge status={row.status || 'published'} />,
    },
    {
      key: 'publishedAt',
      labelKey: 'common.save',
      render: (row) => formatDateTime(row.publishedAt),
    },
  ];

  return (
    <div className="page">
      <PageHeader title="signals.title" />
      <section className="page__section card">
        <DataTable
          columns={columns}
          data={signals.items}
          loading={signals.loading}
          mobileCardTitle="pair"
        />
      </section>
    </div>
  );
}

export default SignalsPage;