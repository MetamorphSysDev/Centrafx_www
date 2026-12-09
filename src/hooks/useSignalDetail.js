import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { parseApiData } from '@/utils/helpers/api';

const REFRESH_MS = 20000;
const LOAD_ERROR = 'tk.desk.loadError';

function signalKey(signal) {
  return signal?.uuid || signal?.id || null;
}

/**
 * Signal record + receipt (counts only) + update timeline for one signal, refreshed while the page is open.
 * acknowledge() records "Got it" — seen-only, it never places, copies or closes a trade.
 * A response is applied only when it still belongs to the id that started the request.
 */
export function useSignalDetail(signalId, { refresh = true } = {}) {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [state, setState] = useState({ signal: null, receipt: null, updates: [], loading: false, error: null });
  const [acking, setAcking] = useState(false);
  const loadRef = useRef(async () => {});
  const activeId = useRef(signalId);

  useEffect(() => {
    activeId.current = signalId;
    let seq = 0;
    let cancelled = false;
    const requestedId = signalId;

    const run = async () => {
      const mySeq = ++seq;
      if (!requestedId || !token) return;
      try {
        const api = cfxApi(token);
        const path = `${API_ROUTES.SIGNALS}/${encodeURIComponent(requestedId)}`;
        const [detail, updates] = await Promise.all([api.get(path), api.get(`${path}/updates`)]);
        if (cancelled || mySeq !== seq) return;
        const signal = parseApiData(detail);
        setState({
          signal,
          receipt: signal?.receipt || null,
          updates: (parseApiData(updates) || []).slice().reverse(),
          loading: false,
          error: null,
        });
      } catch {
        if (cancelled || mySeq !== seq) return;
        setState((current) => {
          if (signalKey(current.signal) && String(signalKey(current.signal)) === String(requestedId)) {
            return { ...current, loading: false, error: LOAD_ERROR };
          }
          return { signal: null, receipt: null, updates: [], loading: false, error: LOAD_ERROR };
        });
      }
    };

    loadRef.current = run;
    setState({ signal: null, receipt: null, updates: [], loading: Boolean(requestedId && token), error: null });
    run();

    if (!refresh) {
      return () => {
        cancelled = true;
        seq += 1;
      };
    }

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') run();
    }, REFRESH_MS);
    return () => {
      cancelled = true;
      seq += 1;
      clearInterval(timer);
    };
  }, [signalId, token, refresh]);

  const acknowledge = useCallback(async () => {
    if (!signalId || !token || acking) return false;
    const requestedId = signalId;
    setAcking(true);
    try {
      const response = await cfxApi(token).post(
        `${API_ROUTES.SIGNALS}/${encodeURIComponent(requestedId)}/acknowledge`
      );
      const receipt = parseApiData(response);
      if (activeId.current !== requestedId || !receipt) return true;
      setState((current) => {
        if (String(signalKey(current.signal)) !== String(requestedId)) return current;
        return { ...current, receipt };
      });
      return true;
    } catch {
      return false;
    } finally {
      setAcking(false);
    }
  }, [signalId, token, acking]);

  return { ...state, acking, acknowledge, reload: () => loadRef.current() };
}
