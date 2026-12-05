import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import AuthCardLayout from './AuthCardLayout';
import Alert from '@/components/common/Alert';
import Loader from '@/components/common/Loader';
import { verifyEmail } from '@/store/features/auth/authSlice';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

function VerifyEmailPage() {
  const { token } = useParams();
  const dispatch = useDispatch();
  const [state, setState] = useState('loading');
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const result = await dispatch(verifyEmail({ token }));
      if (!active) return;
      if (verifyEmail.rejected.match(result)) {
        setState('error');
        setError(result.payload?.message);
        return;
      }
      setState('ok');
    })();
    return () => {
      active = false;
    };
  }, [dispatch, token]);

  return (
    <AuthCardLayout titleKey="auth.verifyEmail" subtitleKey="auth.signInSubtitle">
      {state === 'loading' ? <Loader /> : null}
      {state === 'ok' ? <Alert variant="success">common.submit</Alert> : null}
      {state === 'error' ? <Alert variant="danger">{error}</Alert> : null}
      <Link to={ROUTES.LOGIN} className="auth-form__link">
        {resolveCopy('auth.signIn')}
      </Link>
    </AuthCardLayout>
  );
}

export default VerifyEmailPage;