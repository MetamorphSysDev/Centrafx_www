import { useSelector } from 'react-redux';

export function useAuth() {
  const auth = useSelector((state) => state.auth);
  const isAuthenticated = !!auth.data?.accessToken;
  const actor = auth.data?.actor || null;
  const actorType = auth.data?.actorType || null;
  const permissions = auth.data?.permissions || [];
  const isAdmin = auth.data?.isAdmin || false;

  return {
    isAuthenticated,
    actor,
    actorType,
    permissions,
    isAdmin,
    verified: auth.verified,
    loading: auth.loading,
    error: auth.error,
    accessToken: auth.data?.accessToken || null,
  };
}