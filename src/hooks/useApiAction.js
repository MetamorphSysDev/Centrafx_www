import { useCallback, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';

/**
 * Runs one API call with the signed-in token and tracks busy/error.
 * `run(method, url, body)` resolves to the response `data` envelope, or throws.
 * `error` is the server message (already human-readable) or a copy key.
 * Token is read from a ref so memoized callers cannot push a stale token into cfxApi.
 */
export function useApiAction() {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(async (method, url, body) => {
    setBusy(true);
    setError(null);
    try {
      const api = cfxApi(tokenRef.current);
      const response =
        method === 'get' || method === 'delete'
          ? await api[method](url)
          : await api[method](url, body ?? {});
      setBusy(false);
      return response?.data?.data ?? response?.data ?? null;
    } catch (err) {
      setBusy(false);
      setError(err?.message || 'common.error');
      throw err;
    }
  }, []);

  return { run, busy, error, setError };
}
