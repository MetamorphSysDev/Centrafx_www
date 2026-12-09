import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES, ACTOR_TYPES } from '@/app/constants/app-constants';
import { parseApiData, parsePaginatedResponse } from '@/utils/helpers/api';
import { fetchAllPages } from '@/utils/helpers/pages';

const LIST_ERROR = 'common.error';
const ACTION_ERROR = 'tk.invite.err.generic';

/** IB invitations: list every page, plus create, resend, and revoke. The API scopes rows to the IB. */
export function useInvitations() {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const seqRef = useRef(0);
  const [state, setState] = useState({
    items: [],
    total: 0,
    truncated: false,
    loading: Boolean(token),
    error: null,
  });

  const load = useCallback(async () => {
    const mySeq = ++seqRef.current;
    const tok = tokenRef.current;
    if (!tok) {
      if (mySeq === seqRef.current) {
        setState((current) => ({ ...current, loading: false, items: [], total: 0, truncated: false, error: null }));
      }
      return;
    }
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const api = cfxApi(tok);
      const result = await fetchAllPages(({ page, pageSize }) =>
        api.get(API_ROUTES.IB_INVITATIONS, { params: { page, pageSize } }).then(parsePaginatedResponse)
      );
      if (mySeq !== seqRef.current) return;
      setState({ ...result, loading: false, error: null });
    } catch {
      if (mySeq !== seqRef.current) return;
      setState((current) => ({ ...current, loading: false, error: LIST_ERROR }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, token]);

  const run = useCallback(
    async (method, url, body) => {
      try {
        const response = await cfxApi(tokenRef.current)[method](url, body);
        await load();
        return { ok: true, data: parseApiData(response) };
      } catch (err) {
        const message = err?.message || err?.data?.message || ACTION_ERROR;
        return { ok: false, error: message };
      }
    },
    [load]
  );

  const create = useCallback(
    ({ email, firstName, lastName, note }) =>
      run('post', API_ROUTES.IB_INVITATIONS, {
        email,
        invite_role: ACTOR_TYPES.CLIENT,
        metadata: { first_name: firstName || undefined, last_name: lastName || undefined, note: note || undefined },
      }),
    [run]
  );
  const resend = useCallback(
    (uuid) => run('post', `${API_ROUTES.IB_INVITATIONS}/${encodeURIComponent(uuid)}/resend`),
    [run]
  );
  const revoke = useCallback(
    (uuid) => run('post', `${API_ROUTES.IB_INVITATIONS}/${encodeURIComponent(uuid)}/revoke`),
    [run]
  );

  return { ...state, reload: load, create, resend, revoke };
}

/** "expired" is derived: the row says pending but the link is past its expiry. */
export function invitationStatus(row) {
  if (row?.status === 'pending' && row.expires_at && new Date(row.expires_at) < new Date()) return 'expired';
  return row?.status || 'pending';
}
