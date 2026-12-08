import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { parseApiData, parsePaginatedResponse } from '@/utils/helpers/api';

function errorText(error) {
  const data = error?.response?.data || error?.data || error;
  return data?.errors?.[0]?.message || data?.message || null;
}

/** IB invitations: list + create + resend (new link) + revoke. The API scopes everything to the IB. */
export function useInvitations({ pageSize = 50 } = {}) {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [state, setState] = useState({ items: [], loading: true, error: null });

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const response = await cfxApi(token).get(API_ROUTES.IB_INVITATIONS, { params: { page: 1, pageSize } });
      const parsed = parsePaginatedResponse(response);
      setState({ items: parsed.items || [], loading: false, error: null });
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error: errorText(error) || 'error' }));
    }
  }, [token, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const run = useCallback(
    async (method, url, body) => {
      try {
        const response = await cfxApi(token)[method](url, body);
        await load();
        return { ok: true, data: parseApiData(response) };
      } catch (error) {
        return { ok: false, error: errorText(error) };
      }
    },
    [token, load]
  );

  const create = useCallback(
    ({ email, firstName, lastName, note }) =>
      run('post', API_ROUTES.IB_INVITATIONS, {
        email,
        invite_role: 'client',
        metadata: { first_name: firstName || undefined, last_name: lastName || undefined, note: note || undefined },
      }),
    [run]
  );
  const resend = useCallback((uuid) => run('post', `${API_ROUTES.IB_INVITATIONS}/${uuid}/resend`), [run]);
  const revoke = useCallback((uuid) => run('post', `${API_ROUTES.IB_INVITATIONS}/${uuid}/revoke`), [run]);

  return { ...state, reload: load, create, resend, revoke };
}

/** "expired" is derived: the row says pending but the link is past its expiry. */
export function invitationStatus(row) {
  if (row?.status === 'pending' && row.expires_at && new Date(row.expires_at) < new Date()) return 'expired';
  return row?.status || 'pending';
}
