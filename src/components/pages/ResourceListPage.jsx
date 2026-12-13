import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { cfxApi } from '@/utils/api/clients';
import DirectoryList from '@/components/lists/DirectoryList';
import Pagination from '@/components/common/Pagination';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { usePermission } from '@/hooks/usePermission';
import { toListRow } from '@/utils/lists/toListRow';

const SEARCH_DEBOUNCE_MS = 300;

export const DEFAULT_COLUMNS = [
  {
    key: 'name',
    labelKey: 'table.name',
    kind: 'identity',
    secondaryKey: 'email',
  },
  {
    key: 'status',
    labelKey: 'table.status',
    render: (row) => (row.status ? <StatusBadge status={row.status} /> : resolveCopy('common.notAvailable')),
  },
  {
    key: 'createdAt',
    labelKey: 'table.createdAt',
    mono: true,
    align: 'end',
    render: (row) => (row.createdAt ? formatDateTime(row.createdAt) : resolveCopy('common.notAvailable')),
  },
];

/**
 * Directory list backed by a Redux slice.
 * When `serverFilterParams` is provided, search + filter are sent to the API (paginated correctly).
 * `filterItem` remains for derived client-only filters (e.g. invitation "expired").
 */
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
  emptyDescription,
  emptyAction,
  actions = [],
  kpis,
  filters = [],
  searchKeys,
  searchPlaceholder = 'common.search',
  getKpis,
  filterItem,
  serverFilterParams,
  hideMark = false,
  countEndpoint,
  countParams,
}) {
  const dispatch = useDispatch();
  const { hasPermission } = usePermission();
  const slice = useSelector((state) => state[sliceKey]);
  const items = useMemo(() => (slice.items || []).map(toListRow), [slice.items]);
  const total = slice.total || items.length;
  const pageSize = slice.pageSize || 15;
  const token = useSelector((state) => state.auth.data?.accessToken);

  // The list lives in the URL (?q=, ?filter=, ?page=): back and forward work, a filtered view can be
  // shared, and the command bar can open a list already searched.
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const defaultFilter = filters[0]?.id || 'all';
  const urlFilter = searchParams.get('filter');
  const filter = filters.some((f) => f.id === urlFilter) ? urlFilter : defaultFilter;
  const urlPage = Math.max(1, Number(searchParams.get('page')) || 1);
  const [query, setQuery] = useState(urlQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery.trim());
  const useServerQuery = typeof serverFilterParams === 'function';
  // server lists page from the URL; client-filtered lists keep the slice's page
  const page = useServerQuery ? urlPage : slice.page || 1;

  const updateUrl = (changes) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) => {
          if (value == null || value === '' || value === false) next.delete(key);
          else next.set(key, String(value));
        });
        return next;
      },
      { replace: true }
    );
  };

  // typing settles, then lands in the URL and resets to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = query.trim();
      setDebouncedQuery(trimmed);
      if (trimmed !== urlQuery.trim()) updateUrl({ q: trimmed, page: null });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  // the URL changed from outside (back button, command bar): follow it
  useEffect(() => {
    if (urlQuery.trim() !== query.trim()) {
      setQuery(urlQuery);
      setDebouncedQuery(urlQuery.trim());
    }
  }, [urlQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  const setFilter = (id) => updateUrl({ filter: id === defaultFilter ? null : id, page: null });

  const listParams = useMemo(() => {
    const params = {};
    if (debouncedQuery) params.search = debouncedQuery;
    if (useServerQuery) Object.assign(params, serverFilterParams(filter) || {});
    return params;
  }, [debouncedQuery, filter, serverFilterParams, useServerQuery]);

  useEffect(() => {
    dispatch(fetchAction({ ...listParams, page: useServerQuery ? urlPage : 1 }));
  }, [dispatch, fetchAction, listParams, useServerQuery ? urlPage : 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPageChange = (nextPage) => {
    if (useServerQuery) updateUrl({ page: nextPage > 1 ? nextPage : null });
    else dispatch(fetchAction({ ...listParams, page: nextPage }));
    document.getElementById('main-content')?.scrollTo?.({ top: 0 });
  };

  // How many rows sit behind each filter chip, for the current search. One tiny request per chip.
  const [filterCounts, setFilterCounts] = useState(null);
  const countKey = JSON.stringify(countParams || {});
  useEffect(() => {
    if (!countEndpoint || !useServerQuery || !filters.length) return undefined;
    let alive = true;
    const api = cfxApi(token);
    Promise.allSettled(
      filters.map((f) =>
        api.get(countEndpoint, {
          params: {
            ...(countParams || {}),
            ...(serverFilterParams(f.id) || {}),
            ...(debouncedQuery ? { search: debouncedQuery } : {}),
            page: 1,
            pageSize: 1,
          },
        })
      )
    ).then((results) => {
      if (!alive) return;
      const counts = {};
      results.forEach((result, i) => {
        const total = result.status === 'fulfilled' ? result.value?.data?.total : null;
        // derived client-side filters (e.g. "expired") have no exact server count
        if (typeof total === 'number' && !filters[i].noCount) counts[filters[i].id] = total;
      });
      setFilterCounts(counts);
    });
    return () => {
      alive = false;
    };
  }, [countEndpoint, countKey, debouncedQuery, token, slice.total, useServerQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  const normalizedColumns = useMemo(() => {
    if (!columns.length) return DEFAULT_COLUMNS;
    if (columns.some((col) => col.kind === 'identity')) return columns;
    const [first, ...rest] = columns;
    const secondaryKey =
      first.secondaryKey || (rest.some((c) => c.key === 'email') ? 'email' : undefined);
    return [
      {
        ...first,
        kind: 'identity',
        secondaryKey,
      },
      ...rest.filter((col) => col.key !== secondaryKey),
    ];
  }, [columns]);

  const visibleItems = useMemo(() => {
    if (useServerQuery && typeof filterItem !== 'function') return items;
    const q = useServerQuery ? '' : query.trim().toLowerCase();
    return items.filter((row) => {
      if (typeof filterItem === 'function' && !filterItem(row, filter)) return false;
      if (!q) return true;
      const keys = searchKeys?.length
        ? searchKeys
        : normalizedColumns.flatMap((col) => [col.key, col.secondaryKey]).filter(Boolean);
      const hay = keys.map((key) => String(row[key] ?? '')).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [items, query, filter, filterItem, searchKeys, normalizedColumns, useServerQuery]);

  const computedKpis = useMemo(() => {
    if (typeof getKpis === 'function') return getKpis(items, total);
    if (Array.isArray(kpis)) return kpis;
    return [];
  }, [getKpis, kpis, items, total]);

  const isFiltered = Boolean(query) || filter !== (filters[0]?.id || 'all');
  const displayTotal = useServerQuery ? total : isFiltered ? visibleItems.length : total;
  const from = visibleItems.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, displayTotal || visibleItems.length);
  const showPagination = useServerQuery ? total > pageSize : !isFiltered && total > pageSize;
  const footer = showPagination ? (
    <Pagination page={page} pageSize={pageSize} total={total} onPageChange={onPageChange} />
  ) : (
    <span>
      {resolveCopy('directory.showing', {
        from: visibleItems.length ? (useServerQuery ? from : Math.min(from, visibleItems.length)) : 0,
        to: useServerQuery
          ? Math.min(to, total)
          : Math.min(to, visibleItems.length) || visibleItems.length,
        total: displayTotal,
      })}
    </span>
  );

  const resolveRowActions = (row) =>
    (actions || [])
      .filter((action) => !action.permission || hasPermission(action.permission))
      .filter((action) => (action.show ? action.show(row) : true))
      .map((action) => ({
        label: action.label,
        labelKey: action.labelKey || action.label,
        variant: action.variant || 'ghost',
        danger: Boolean(action.danger),
        onClick: action.onClick,
      }));

  return (
    <DirectoryList
      titleKey={titleKey}
      subtitle={subtitle}
      createPath={createPath}
      createLabelKey={createLabelKey}
      createPermission={createPermission}
      secondaryAction={secondaryAction}
      kpis={computedKpis}
      searchPlaceholder={searchPlaceholder}
      searchValue={query}
      onSearchChange={setQuery}
      hasAnyItems={items.length > 0 || total > 0}
      filters={filters}
      filterValue={filter}
      filterCounts={filterCounts}
      onFilterChange={setFilter}
      columns={normalizedColumns}
      items={visibleItems}
      loading={slice.loading}
      error={slice.error}
      emptyMessage={emptyMessage || 'common.noRecords'}
      emptyDescription={emptyDescription}
      emptyAction={emptyAction}
      onRowClick={onRowClick}
      rowActions={actions.length ? resolveRowActions : null}
      footer={footer}
      hideMark={hideMark}
    />
  );
}

export default ResourceListPage;
