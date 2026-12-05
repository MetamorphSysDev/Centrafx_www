import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/tables/DataTable';
import Pagination from '@/components/common/Pagination';
import StatusBadge from '@/components/common/StatusBadge';
import Can from '@/components/guards/Can';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const DEFAULT_COLUMNS = [
  { key: 'name', labelKey: 'table.name' },
  { key: 'email', labelKey: 'table.email' },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => <StatusBadge status={row.status || 'pending'} />,
  },
  {
    key: 'createdAt',
    labelKey: 'table.createdAt',
    render: (row) => formatDateTime(row.createdAt),
  },
];

function ResourceListPage({
  titleKey,
  sliceKey,
  fetchAction,
  columns = DEFAULT_COLUMNS,
  createPath,
  createLabelKey = 'common.create',
  createPermission,
  onRowClick,
  emptyMessage,
}) {
  const dispatch = useDispatch();
  const slice = useSelector((state) => state[sliceKey]);

  useEffect(() => {
    dispatch(fetchAction({}));
  }, [dispatch, fetchAction]);

  const onPageChange = (page) => {
    dispatch(fetchAction({ page }));
  };

  const createAction = createPath ? (
    <Can permission={createPermission}>
      <Link to={createPath} className="btn btn-primary btn-md">
        {resolveCopy(createLabelKey)}
      </Link>
    </Can>
  ) : null;

  return (
    <div className="page page--list">
      <PageHeader title={titleKey} actions={createAction} />
      <section className="page__section card">
        <DataTable
          columns={columns}
          data={slice.items}
          loading={slice.loading}
          emptyMessage={emptyMessage}
          onRowClick={onRowClick}
          mobileCardTitle="name"
          footer={
            <Pagination
              page={slice.page}
              total={slice.total}
              pageSize={slice.pageSize}
              onPageChange={onPageChange}
            />
          }
        />
      </section>
    </div>
  );
}

export default ResourceListPage;