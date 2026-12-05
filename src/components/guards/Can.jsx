import { usePermission } from '@/hooks/usePermission';

function Can({ permission, any, children, fallback = null }) {
  const { hasPermission, hasAnyPermission } = usePermission();

  if (any?.length) {
    return hasAnyPermission(any) ? children : fallback;
  }

  if (permission && !hasPermission(permission)) {
    return fallback;
  }

  return children;
}

export default Can;