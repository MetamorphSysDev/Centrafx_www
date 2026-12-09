import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';

/**
 * Runs one API call with the signed-in token and tracks busy/error.
 * `run(method, url, body)` resolves to the response `data` envelope, or throws.
 * `error` is the server message (already human-readable) or a copy key.
 */
export function useApiAction() {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(
    async (method, url, body) => {
      setBusy(true);
      setError(null);
      try {
        const api = cfxApi(token);
        const response = method === 'get' || method === 'delete' ? await api[method](url, body) : await api[method](url, body ?? {});
        setBusy(false);
        return response?.data?.data ?? response?.data ?? null;
      } catch (err) {
        setBusy(false);
        setError(err?.message || 'common.error');
        throw err;
      }
    },
    [token]
  );

  return { run, busy, error, setError };
}
