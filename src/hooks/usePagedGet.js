import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';
import { parsePaginatedResponse } from '@/utils/helpers/api';
import { fetchAllPages } from '@/utils/helpers/pages';

/** Loads every page of a GET collection. `error` is a copy key. */
export function usePagedGet(url) {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const seqRef = useRef(0);
  const [state, setState] = useState({
    items: [],
    total: 0,
    truncated: false,
    loading: Boolean(token && url),
    error: null,
  });

  const load = useCallback(async () => {
    const mySeq = ++seqRef.current;
    const tok = tokenRef.current;
    if (!tok || !url) {
      if (mySeq === seqRef.current) {
        setState((current) => ({ ...current, loading: false, items: tok ? current.items : [], error: null }));
      }
      return;
    }
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const api = cfxApi(tok);
      const result = await fetchAllPages(({ page, pageSize }) =>
        api.get(url, { params: { page, pageSize } }).then(parsePaginatedResponse)
      );
      if (mySeq !== seqRef.current) return;
      setState({ ...result, loading: false, error: null });
    } catch {
      if (mySeq !== seqRef.current) return;
      setState((current) => ({ ...current, loading: false, error: 'common.error' }));
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load, token]);

  return { ...state, reload: load };
}
