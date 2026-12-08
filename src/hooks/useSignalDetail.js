import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { parseApiData } from '@/utils/helpers/api';

const REFRESH_MS = 20000;

/**
 * Signal record + receipt (counts only) + update timeline for one signal, refreshed while the page is open.
 * acknowledge() records "Got it" — seen-only, it never places, copies or closes a trade.
 */
export function useSignalDetail(signalId, { refresh = true } = {}) {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [state, setState] = useState({ signal: null, receipt: null, updates: [], loading: false, error: null });
  const [acking, setAcking] = useState(false);
  const alive = useRef(true);

  const load = useCallback(async () => {
    if (!signalId || !token) return;
    const api = cfxApi(token);
    try {
      const [detail, updates] = await Promise.all([
        api.get(`${API_ROUTES.SIGNALS}/${signalId}`),
        api.get(`${API_ROUTES.SIGNALS}/${signalId}/updates`),
      ]);
      if (!alive.current) return;
      const signal = parseApiData(detail);
      setState({
        signal,
        receipt: signal?.receipt || null,
        updates: (parseApiData(updates) || []).slice().reverse(),
        loading: false,
        error: null,
      });
    } catch (error) {
      if (alive.current) setState((s) => ({ ...s, loading: false, error }));
    }
  }, [signalId, token]);

  useEffect(() => {
    alive.current = true;
    setState((s) => ({ ...s, loading: true }));
    load();
    if (!refresh) return () => { alive.current = false; };
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, REFRESH_MS);
    return () => {
      alive.current = false;
      clearInterval(timer);
    };
  }, [load, refresh]);

  const acknowledge = useCallback(async () => {
    if (!signalId || !token || acking) return false;
    setAcking(true);
    try {
      const response = await cfxApi(token).post(`${API_ROUTES.SIGNALS}/${signalId}/acknowledge`);
      const receipt = parseApiData(response);
      if (alive.current && receipt) setState((s) => ({ ...s, receipt }));
      return true;
    } catch {
      return false;
    } finally {
      if (alive.current) setAcking(false);
    }
  }, [signalId, token, acking]);

  return { ...state, acking, acknowledge, reload: load };
}
