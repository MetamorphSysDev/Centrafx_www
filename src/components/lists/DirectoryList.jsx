import clsx from 'clsx';
import { useEffect, useId, useRef, useState } from 'react';
import Can from '@/components/guards/Can';
import EmptyState from '@/components/common/EmptyState';
import Loader from '@/components/common/Loader';
import { Link } from 'react-router-dom';
import { resolveCopy } from '@/utils/helpers/copy';

// Grid templates for each column count are generated in _directory-list.scss.
const MAX_DATA_COLUMNS = 8;

function initialsFrom(value) {
  const text = String(value || '').trim();
  const parts = text.split(/[\s@_.-]+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length > 1) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  const word = parts[0];
  const innerCapital = word.slice(1).match(/[A-Z]/);
  if (innerCapital) return `${word[0]}${innerCapital[0]}`.toUpperCase();
  return word.slice(0, 2).toUpperCase();
}

function cellContent(column, row) {
  if (typeof column.render === 'function') return column.render(row);
  const value = row?.[column.key];
  if (value == null || value === '') return resolveCopy('common.notAvailable');
  return value;
}

function SearchIcon() {
  return (
    <svg
      className="directory-search__icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="8.75" cy="8.75" r="5.75" />
      <path d="m13.25 13.25 4 4" />
    </svg>
  );
}

function DirectoryHead({ identityColumn, dataColumns, rowActions, hideMark }) {
  return (
    <div className="directory-row directory-row--head" role="row">
      {hideMark ? null : <span aria-hidden="true" />}
      <span role="columnheader">
        {resolveCopy(identityColumn?.labelKey || identityColumn?.label || 'table.name')}
      </span>
      <div className="directory-row__meta">
        {dataColumns.map((col) => (
          <span key={col.key} role="columnheader" className={col.align === 'end' ? 'is-end' : undefined}>
            {resolveCopy(col.labelKey || col.label)}
          </span>
        ))}
      </div>
      {rowActions ? (
        <span role="columnheader" className="is-end directory-row__actions-head">
          {resolveCopy('common.actions')}
        </span>
      ) : null}
    </div>
  );
}

function rowIdentity(identityColumn, row) {
  const title =
    typeof identityColumn?.getTitle === 'function'
      ? identityColumn.getTitle(row)
      : row[identityColumn?.key] || row.name || resolveCopy('common.notAvailable');
  const secondary =
    typeof identityColumn?.getSecondary === 'function'
      ? identityColumn.getSecondary(row)
      : identityColumn?.secondaryKey
        ? row[identityColumn.secondaryKey]
        : null;
  return { title, secondary };
}

const INLINE_ACTIONS = 2;

function ActionButton({ action, row }) {
  return (
    <button
      type="button"
      className={clsx(
        'btn btn-sm',
        action.variant === 'primary' ? 'btn-primary' : 'btn-ghost',
        action.danger && 'is-danger'
      )}
      onClick={(e) => {
        e.stopPropagation();
        action.onClick?.(row);
      }}
    >
      {resolveCopy(action.labelKey || action.label)}
    </button>
  );
}

/** Up to two actions sit inline; more fold into a "More" menu so rows stay one line. */
function RowActions({ actions, row }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        ref.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (actions.length <= INLINE_ACTIONS) {
    return actions.map((action) => <ActionButton key={action.label || action.labelKey} action={action} row={row} />);
  }
  const [first, ...rest] = actions;
  return (
    <>
      <ActionButton action={first} row={row} />
      <div className="row-actions" ref={ref}>
        <button
          type="button"
          className="btn btn-sm btn-ghost row-actions__more"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={resolveCopy('common.moreActions')}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((v) => !v);
          }}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
            <circle cx="3" cy="8" r="1.4" fill="currentColor" />
            <circle cx="8" cy="8" r="1.4" fill="currentColor" />
            <circle cx="13" cy="8" r="1.4" fill="currentColor" />
          </svg>
        </button>
        {open ? (
          <div className="row-actions__menu" role="menu" id={menuId}>
            {rest.map((action) => (
              <button
                key={action.label || action.labelKey}
                type="button"
                role="menuitem"
                className={clsx('row-actions__item', action.danger && 'is-danger')}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  action.onClick?.(row);
                }}
              >
                {resolveCopy(action.labelKey || action.label)}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}

function DirectoryRow({ row, identityColumn, dataColumns, actions, hasActions, hideMark, onRowClick }) {
  const { title, secondary } = rowIdentity(identityColumn, row);
  const markText = typeof identityColumn?.getMark === 'function' ? identityColumn.getMark(row) : title;

  return (
    <article
      className="directory-row"
      role="row"
      tabIndex={onRowClick ? 0 : undefined}
      onClick={onRowClick ? () => onRowClick(row) : undefined}
      onKeyDown={
        onRowClick
          ? (e) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onRowClick(row);
              }
            }
          : undefined
      }
    >
      {hideMark ? null : (
        <div className="directory-mark" aria-hidden="true">
          {initialsFrom(markText)}
        </div>
      )}
      <div className="directory-row__name" role="cell">
        <strong>{title}</strong>
        {secondary ? <span className="directory-row__secondary">{secondary}</span> : null}
      </div>
      <div className="directory-row__meta">
        {dataColumns.map((col) => (
          <div
            key={col.key}
            role="cell"
            className={clsx('directory-row__cell', {
              'is-pill': col.pill,
              'is-mono': col.mono,
              'is-end': col.align === 'end',
              'is-muted': col.muted,
              'is-wide': col.wide,
            })}
          >
            {col.pill ? <span className="directory-pill">{cellContent(col, row)}</span> : cellContent(col, row)}
          </div>
        ))}
      </div>
      {hasActions ? (
        <div className="directory-row__actions" role="cell">
          <RowActions actions={actions || []} row={row} />
        </div>
      ) : null}
    </article>
  );
}

function DirectoryToolbar({ searchPlaceholder, searchValue, onSearchChange, showSearch, filters, filterValue, onFilterChange }) {
  if (!showSearch && !filters.length) return null;
  const placeholder = resolveCopy(searchPlaceholder);
  return (
    <div className="directory-toolbar">
      {showSearch ? (
        <label className="directory-search">
          <SearchIcon />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
          />
        </label>
      ) : (
        <span />
      )}
      {filters.length ? (
        <div className="directory-filters" role="group">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filterValue === item.id}
              className={clsx('directory-chip', filterValue === item.id && 'is-active')}
              onClick={() => onFilterChange?.(item.id)}
            >
              {resolveCopy(item.labelKey || item.label)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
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
  hasAnyItems,
  filters = [],
  filterValue = 'all',
  onFilterChange,
  columns = [],
  items = [],
  loading = false,
  error = null,
  emptyMessage = 'common.noRecords',
  emptyDescription = null,
  emptyAction = null,
  onRowClick,
  rowActions,
  footer = null,
  ariaLabel,
  hideMark = false,
}) {
  const identityColumn = columns.find((col) => col.kind === 'identity') || columns[0];
  const dataColumns = columns.filter((col) => col !== identityColumn).slice(0, MAX_DATA_COLUMNS);
  const hasData = hasAnyItems ?? items.length > 0;
  const showSearch = Boolean(onSearchChange) && (hasData || Boolean(searchValue));
  const isFiltered = Boolean(searchValue) || (filters.length > 0 && filterValue !== filters[0]?.id);

  const gridClass = clsx(
    'directory-list',
    `directory-list--cols-${dataColumns.length}`,
    rowActions && 'directory-list--actions',
    hideMark && 'directory-list--no-mark'
  );

  return (
    <div className="page page--directory">
      <div className="page-head">
        <div className="page-head__text">
          <h1>{resolveCopy(titleKey)}</h1>
          {subtitle ? <p>{resolveCopy(subtitle)}</p> : null}
        </div>
        <div className="chip-row">
          {secondaryAction}
          {createPath ? (
            <Can permission={createPermission}>
              <Link to={createPath} className="btn btn-primary btn-sm">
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
        <DirectoryToolbar
          searchPlaceholder={searchPlaceholder}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          showSearch={showSearch}
          filters={hasData || isFiltered ? filters : []}
          filterValue={filterValue}
          onFilterChange={onFilterChange}
        />

        {loading && !items.length ? (
          <Loader />
        ) : items.length ? (
          <>
            <div className={gridClass} role="table" aria-label={resolveCopy(ariaLabel || titleKey)}>
              <DirectoryHead
                identityColumn={identityColumn}
                dataColumns={dataColumns}
                rowActions={rowActions}
                hideMark={hideMark}
              />
              {items.map((row, index) => (
                <DirectoryRow
                  key={row.id ?? row.uuid ?? index}
                  row={row}
                  identityColumn={identityColumn}
                  dataColumns={dataColumns}
                  actions={typeof rowActions === 'function' ? rowActions(row) : rowActions}
                  hasActions={Boolean(rowActions)}
                  hideMark={hideMark}
                  onRowClick={onRowClick}
                />
              ))}
            </div>
            {footer ? <footer className="directory-foot">{footer}</footer> : null}
          </>
        ) : (
          <EmptyState
            compact
            title={error ? 'common.error' : isFiltered ? 'directory.noMatches' : emptyMessage}
            description={error || (isFiltered ? null : emptyDescription)}
            action={error || isFiltered ? null : emptyAction}
          />
        )}
      </section>
    </div>
  );
}

export default DirectoryList;
