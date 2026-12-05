import { Navigate, Outlet } from 'react-router-dom';
import { usePermission } from '@/hooks/usePermission';
import { ROUTES } from '@/app/constants/app-constants';

function RequirePermission({ permission, any }) {
  const { hasPermission, hasAnyPermission } = usePermission();

  if (any?.length && !hasAnyPermission(any)) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  if (permission && !hasPermission(permission)) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  return <Outlet />;
}

export default RequirePermission;