import clsx from 'clsx';
import { usePermission } from '@/hooks/usePermission';
import EmptyState from '@/components/common/EmptyState';
import RowActionsMenu from '@/components/tables/RowActionsMenu';
import { resolveCopy } from '@/utils/helpers/copy';
import SkeletonList from '@/components/common/SkeletonList';

function alignClass(prefix, align) {
  if (align === 'end') return `${prefix}--end`;
  if (align === 'center') return `${prefix}--center`;
  return `${prefix}--start`;
}

/** Column widths are tokens (`size: 'xs' | 'sm' | 'md'`) mapped to classes in _tables.scss. */
function columnClass(col) {
  return col?.size ? `data-table__col--${col.size}` : undefined;
}

function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyMessage = 'common.noRecords',
  onRowClick,
  actions = [],
  actionsLabel = '',
  actionsAlign = 'end',
  className = '',
  density = 'default',
  meta = null,
  footer = null,
  mobileCardTitle,
}) {
  const { hasPermission } = usePermission();
  const emptyText = resolveCopy(emptyMessage);
  const actionsText = actionsLabel ? resolveCopy(actionsLabel) : '';

  const visibleActions = actions.filter(
    (action) => !action.permission || hasPermission(action.permission)
  );
  const showActions = visibleActions.length > 0;

  const resolveActions = (row) =>
    visibleActions.filter((action) => (action.show ? action.show(row) : true));

  const rootClass = clsx(
    'data-table',
    density === 'compact' && 'data-table--compact',
    className
  );

  if (loading && data.length === 0) {
    return (
      <div className={rootClass}>
        <SkeletonList rows={6} />
        {footer ? <div className="data-table__footer">{footer}</div> : null}
      </div>
    );
  }

  if (!loading && data.length === 0) {
    return (
      <div className={rootClass}>
        {emptyMessage != null ? <EmptyState title={emptyText} /> : null}
        {footer ? <div className="data-table__footer">{footer}</div> : null}
      </div>
    );
  }

  return (
    <div className={rootClass}>
      {meta ? <div className="data-table__meta">{meta}</div> : null}

      <DataTableBody
        columns={columns}
        data={data}
        onRowClick={onRowClick}
        showActions={showActions}
        actionsText={actionsText}
        actionsAlign={actionsAlign}
        resolveActions={resolveActions}
        mobileCardTitle={mobileCardTitle}
      />

      {footer ? <div className="data-table__footer">{footer}</div> : null}
    </div>
  );
}

function DataTableBody({
  columns,
  data,
  onRowClick,
  showActions,
  actionsText,
  actionsAlign,
  resolveActions,
  mobileCardTitle,
}) {
  return (
    <>
      <div className="data-table__cards">
        {data.map((row, rowIndex) => {
          const titleCol = columns.find((c) => c.key === mobileCardTitle) || columns[0];
          const title =
            typeof titleCol?.render === 'function'
              ? titleCol.render(row)
              : row[titleCol?.key];

          return (
            <article
              key={row.id ?? rowIndex}
              className="data-table-card"
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              role={onRowClick ? 'button' : undefined}
              tabIndex={onRowClick ? 0 : undefined}
            >
              <header className="data-table-card__head">
                <h3>{title}</h3>
                {showActions ? (
                  <RowActionsMenu actions={resolveActions(row)} row={row} />
                ) : null}
              </header>
              <dl className="data-table-card__grid">
                {columns.map((col) => (
                  <div key={col.key} className="data-table-card__row">
                    <dt>{resolveCopy(col.labelKey || col.label)}</dt>
                    <dd>
                      {typeof col.render === 'function' ? col.render(row) : row[col.key]}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          );
        })}
      </div>

      <div className="data-table__scroll">
        <table className="data-table__table">
          <colgroup>
            {columns.map((col) => (
              <col key={col.key} className={columnClass(col)} />
            ))}
            {showActions ? <col className="data-table__col--xs" /> : null}
          </colgroup>
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={clsx(alignClass('data-table__th', col.align), columnClass(col))}
                >
                  {resolveCopy(col.labelKey || col.label)}
                </th>
              ))}
              {showActions ? (
                <th
                  className={clsx(alignClass('data-table__th', actionsAlign), 'data-table__col--xs')}
                >
                  {actionsText}
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr
                key={row.id ?? rowIndex}
                className={onRowClick ? 'data-table__row--clickable' : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={clsx(alignClass('data-table__td', col.align), columnClass(col))}
                  >
                    {typeof col.render === 'function' ? col.render(row) : row[col.key]}
                  </td>
                ))}
                {showActions ? (
                  <td className={alignClass('data-table__td', actionsAlign)}>
                    <RowActionsMenu actions={resolveActions(row)} row={row} />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default DataTable;