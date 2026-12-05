import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/app/constants/app-constants';
import Loader from '@/components/common/Loader';
import { fetchMe } from '@/store/features/auth/authSlice';

function ProtectedRoute() {
  const dispatch = useDispatch();
  const { isAuthenticated, verified, loading } = useAuth();

  useEffect(() => {
    if (isAuthenticated) dispatch(fetchMe());
  }, [dispatch, isAuthenticated]);

  if (loading || (isAuthenticated && !verified)) {
    return <Loader fullPage />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;