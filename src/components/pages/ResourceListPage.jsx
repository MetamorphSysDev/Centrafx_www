import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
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
  subtitle,
  sliceKey,
  fetchAction,
  columns = DEFAULT_COLUMNS,
  createPath,
  createLabelKey = 'common.create',
  createPermission,
  secondaryAction,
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
      <Link to={createPath} className="btn--primary btn--sm">
        {resolveCopy(createLabelKey)}
      </Link>
    </Can>
  ) : null;

  return (
    <div className="page page--list">
      <div className="page-head">
        <div>
          <h3>{resolveCopy(titleKey)}</h3>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        <div className="chip-row">
          {secondaryAction}
          {createAction}
        </div>
      </div>

      <section className="panel">
        <div className="panel__body">
          <DataTable
            columns={columns}
            data={slice.items || []}
            loading={slice.loading}
            emptyMessage={emptyMessage || 'common.noRecords'}
            onRowClick={onRowClick}
            mobileCardTitle={columns[0]?.key}
          />
          {slice.total > (slice.pageSize || 15) ? (
            <Pagination
              page={slice.page}
              pageSize={slice.pageSize}
              total={slice.total}
              onPageChange={onPageChange}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}

export default ResourceListPage;
