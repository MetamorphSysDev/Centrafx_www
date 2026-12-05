import { useAuth } from '@/hooks/useAuth';
import { hasAnyPermission, hasPermission } from '@/utils/helpers/permissions';

export function usePermission() {
  const { permissions, isAdmin } = useAuth();

  return {
    permissions,
    isAdmin,
    hasPermission: (permission) => hasPermission(permissions, permission, isAdmin),
    hasAnyPermission: (list) => hasAnyPermission(permissions, list, isAdmin),
  };
}
