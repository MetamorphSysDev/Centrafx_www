import Can from '@/components/guards/Can';
import EmptyState from '@/components/common/EmptyState';
import Loader from '@/components/common/Loader';
import { Link } from 'react-router-dom';
import { resolveCopy } from '@/utils/helpers/copy';

function initialsFrom(value) {
  const parts = String(value || '')
    .trim()
    .split(/[\s@_.-]+/)
    .filter(Boolean);
  if (!parts.length) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

function markModifier(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  if (key === 'admin') return 'directory-mark--admin';
  if (key === 'client') return 'directory-mark--client';
  if (key === 'ib') return 'directory-mark--ib';
  if (key === 'signal_provider') return 'directory-mark--sp';
  if (key === 'staff') return 'directory-mark--staff';
  return 'directory-mark--default';
}

function cellContent(column, row) {
  if (typeof column.render === 'function') return column.render(row);
  const value = row?.[column.key];
  if (value == null || value === '') return '—';
  return value;
}

function DirectoryList({
  titleKey,
  subtitle,
  createPath,
  createLabelKey = 'common.create',
  createPermission,
  secondaryAction = null,
  kpis = [],
  searchPlaceholder = 'common.search',
  searchValue = '',
  onSearchChange,
  filters = [],
  filterValue = 'all',
  onFilterChange,
  columns = [],
  items = [],
  loading = false,
  error = null,
  emptyMessage = 'common.noRecords',
  onRowClick,
  rowActions,
  footer = null,
  ariaLabel,
}) {
  const identityColumn = columns.find((col) => col.kind === 'identity') || columns[0];
  const dataColumns = columns.filter((col) => col !== identityColumn);

  const gridTemplate = [
    '2.6rem',
    'minmax(0, 1.35fr)',
    ...dataColumns.map((col) => col.width || 'minmax(0, 1fr)'),
    rowActions ? '10.5rem' : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="page page--directory">
      <div className="page-head">
        <div>
          <h3>{resolveCopy(titleKey)}</h3>
          {subtitle ? <p>{resolveCopy(subtitle)}</p> : null}
        </div>
        <div className="chip-row">
          {secondaryAction}
          {createPath ? (
            <Can permission={createPermission}>
              <Link to={createPath} className="btn--primary btn--sm">
                {resolveCopy(createLabelKey)}
              </Link>
            </Can>
          ) : null}
        </div>
      </div>

      {kpis.length ? (
        <div className={`directory-kpi directory-kpi--${Math.min(kpis.length, 4)}`}>
          {kpis.map((kpi) => (
            <div key={kpi.labelKey || kpi.label} className="directory-kpi__card">
              <span>{resolveCopy(kpi.labelKey || kpi.label)}</span>
              <strong>{kpi.value}</strong>
            </div>
          ))}
        </div>
      ) : null}

      <section className="directory-panel">
        {(onSearchChange || filters.length) ? (
          <div className="directory-toolbar">
            {onSearchChange ? (
              <label className="directory-search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={resolveCopy(searchPlaceholder)}
                  aria-label={resolveCopy(searchPlaceholder)}
                />
              </label>
            ) : <span />}
            {filters.length ? (
              <div className="directory-filters" role="group">
                {filters.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`directory-chip${filterValue === item.id ? ' is-active' : ''}`}
                    onClick={() => onFilterChange?.(item.id)}
                  >
                    {resolveCopy(item.labelKey || item.label)}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {loading && !items.length ? (
          <Loader />
        ) : items.length ? (
          <>
            <div
              className="directory-list"
              role="table"
              aria-label={resolveCopy(ariaLabel || titleKey)}
              style={{ '--directory-cols': gridTemplate }}
            >
              <div className="directory-row directory-row--head" role="row">
                <span />
                <span role="columnheader">
                  {resolveCopy(identityColumn?.labelKey || identityColumn?.label || 'table.name')}
                </span>
                {dataColumns.map((col) => (
                  <span
                    key={col.key}
                    role="columnheader"
                    className={col.align === 'end' ? 'is-end' : undefined}
                  >
                    {resolveCopy(col.labelKey || col.label)}
                  </span>
                ))}
                {rowActions ? (
                  <span role="columnheader" className="is-end">
                    {resolveCopy('common.actions')}
                  </span>
                ) : null}
              </div>

              {items.map((row, index) => {
                const title =
                  typeof identityColumn?.getTitle === 'function'
                    ? identityColumn.getTitle(row)
                    : row[identityColumn?.key] || row.name || '—';
                const secondary =
                  typeof identityColumn?.getSecondary === 'function'
                    ? identityColumn.getSecondary(row)
                    : identityColumn?.secondaryKey
                      ? row[identityColumn.secondaryKey]
                      : null;
                const markSource =
                  typeof identityColumn?.getMark === 'function'
                    ? identityColumn.getMark(row)
                    : identityColumn?.markKey
                      ? row[identityColumn.markKey]
                      : title;
                const actions = typeof rowActions === 'function' ? rowActions(row) : rowActions;

                return (
                  <article
                    key={row.id ?? row.uuid ?? index}
                    className="directory-row"
                    role="row"
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                  >
                    <div className={`directory-mark ${markModifier(markSource)}`} aria-hidden="true">
                      {initialsFrom(title)}
                    </div>
                    <div className="directory-row__name">
                      <strong>{title}</strong>
                      {secondary ? <code>{secondary}</code> : null}
                    </div>
                    {dataColumns.map((col) => (
                      <div
                        key={col.key}
                        className={`directory-row__cell${col.pill ? ' is-pill' : ''}${col.mono ? ' is-mono' : ''}${col.align === 'end' ? ' is-end' : ''}${col.muted ? ' is-muted' : ''}`}
                      >
                        {col.pill ? (
                          <span className={`directory-pill${col.pillTone === 'accent' ? ' directory-pill--accent' : ''}`}>
                            {cellContent(col, row)}
                          </span>
                        ) : (
                          cellContent(col, row)
                        )}
                      </div>
                    ))}
                    {rowActions ? (
                      <div className="directory-row__actions">
                        {(actions || []).map((action) => (
                          <button
                            key={action.label || action.labelKey}
                            type="button"
                            className={`btn--sm ${action.variant === 'primary' ? 'btn--primary' : 'btn--ghost'}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              action.onClick?.(row);
                            }}
                          >
                            {resolveCopy(action.labelKey || action.label)}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
            {footer ? <footer className="directory-foot">{footer}</footer> : null}
          </>
        ) : (
          <EmptyState
            compact
            title={error ? 'common.error' : emptyMessage}
            description={error || null}
          />
        )}
      </section>
    </div>
  );
}

export default DirectoryList;
