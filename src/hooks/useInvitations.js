import { useCallback, useEffect, useState } from 'react';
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
  const [state, setState] = useState({
    items: [],
    total: 0,
    truncated: false,
    loading: true,
    error: null,
  });

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const api = cfxApi(token);
      const result = await fetchAllPages(({ page, pageSize }) =>
        api.get(API_ROUTES.IB_INVITATIONS, { params: { page, pageSize } }).then(parsePaginatedResponse)
      );
      setState({ ...result, loading: false, error: null });
    } catch {
      setState((current) => ({ ...current, loading: false, error: LIST_ERROR }));
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const run = useCallback(
    async (method, url, body) => {
      try {
        const response = await cfxApi(token)[method](url, body);
        await load();
        return { ok: true, data: parseApiData(response) };
      } catch {
        return { ok: false, error: ACTION_ERROR };
      }
    },
    [token, load]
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
