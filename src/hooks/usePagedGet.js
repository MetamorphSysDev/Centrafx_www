import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';
import { parsePaginatedResponse } from '@/utils/helpers/api';
import { fetchAllPages } from '@/utils/helpers/pages';

/** Loads every page of a GET collection. `error` is a copy key. */
export function usePagedGet(url) {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [state, setState] = useState({
    items: [],
    total: 0,
    truncated: false,
    loading: true,
    error: null,
  });

  const load = useCallback(async () => {
    if (!token || !url) return;
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const api = cfxApi(token);
      const result = await fetchAllPages(({ page, pageSize }) =>
        api.get(url, { params: { page, pageSize } }).then(parsePaginatedResponse)
      );
      setState({ ...result, loading: false, error: null });
    } catch {
      setState((current) => ({ ...current, loading: false, error: 'common.error' }));
    }
  }, [token, url]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
