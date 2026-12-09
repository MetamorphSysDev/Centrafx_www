import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { parseApiData } from '@/utils/helpers/api';

const REFRESH_MS = 20000;
const LOAD_ERROR = 'tk.desk.loadError';
const ACK_ERROR = 'tk.gotit.error';

function signalKey(signal) {
  return signal?.uuid || signal?.id || null;
}

/**
 * Signal record + receipt (counts only) + update timeline for one signal, refreshed while the page is open.
 * acknowledge() records "Got it" — seen-only, it never places, copies or closes a trade.
 * A response is applied only when it still belongs to the id that started the request.
 * Token refresh does not wipe the current record; only signalId changes reset state.
 */
export function useSignalDetail(signalId, { refresh = true } = {}) {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const [state, setState] = useState({ signal: null, receipt: null, updates: [], loading: false, error: null });
  const [acking, setAcking] = useState(false);
  const [ackError, setAckError] = useState(null);
  const loadRef = useRef(async () => {});
  const activeId = useRef(signalId);
  const seqRef = useRef(0);

  useEffect(() => {
    activeId.current = signalId;
    let cancelled = false;
    const requestedId = signalId;
    seqRef.current += 1;
    const effectSeq = seqRef.current;

    const run = async () => {
      const mySeq = ++seqRef.current;
      const tok = tokenRef.current;
      if (!requestedId || !tok) {
        if (!cancelled && mySeq === seqRef.current) {
          setState((current) => ({
            ...current,
            loading: false,
            error: requestedId && !tok ? current.error : current.error,
            ...(requestedId ? {} : { signal: null, receipt: null, updates: [] }),
          }));
        }
        return;
      }
      try {
        const api = cfxApi(tok);
        const path = `${API_ROUTES.SIGNALS}/${encodeURIComponent(requestedId)}`;
        const [detail, updates] = await Promise.all([api.get(path), api.get(`${path}/updates`)]);
        if (cancelled || mySeq !== seqRef.current || activeId.current !== requestedId) return;
        const signal = parseApiData(detail);
        setState({
          signal,
          receipt: signal?.receipt || null,
          updates: (parseApiData(updates) || []).slice().reverse(),
          loading: false,
          error: null,
        });
      } catch {
        if (cancelled || mySeq !== seqRef.current || activeId.current !== requestedId) return;
        setState((current) => {
          if (signalKey(current.signal) && String(signalKey(current.signal)) === String(requestedId)) {
            return { ...current, loading: false, error: LOAD_ERROR };
          }
          return { signal: null, receipt: null, updates: [], loading: false, error: LOAD_ERROR };
        });
      }
    };

    loadRef.current = run;
    setState({ signal: null, receipt: null, updates: [], loading: Boolean(requestedId && tokenRef.current), error: null });
    setAckError(null);
    run();

    if (!refresh) {
      return () => {
        cancelled = true;
        seqRef.current = Math.max(seqRef.current, effectSeq) + 1;
      };
    }

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') run();
    }, REFRESH_MS);
    return () => {
      cancelled = true;
      seqRef.current = Math.max(seqRef.current, effectSeq) + 1;
      clearInterval(timer);
    };
  }, [signalId, refresh]);

  useEffect(() => {
    if (token && signalId) loadRef.current();
  }, [token, signalId]);

  const acknowledge = useCallback(async () => {
    if (!signalId || !tokenRef.current || acking) return false;
    const requestedId = signalId;
    setAcking(true);
    setAckError(null);
    try {
      const response = await cfxApi(tokenRef.current).post(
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
      setAckError(ACK_ERROR);
      return false;
    } finally {
      setAcking(false);
    }
  }, [signalId, acking]);

  return { ...state, acking, ackError, acknowledge, reload: () => loadRef.current() };
}
