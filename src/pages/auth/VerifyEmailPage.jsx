import { useEffect, useRef, useState } from 'react';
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
  // Tokens are single-use: StrictMode re-runs effects, so both runs must share one request.
  const request = useRef(null);

  useEffect(() => {
    let active = true;
    if (request.current?.token !== token) {
      request.current = { token, promise: dispatch(verifyEmail({ token })) };
    }
    (async () => {
      const result = await request.current.promise;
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
    <AuthCardLayout titleKey="auth.verifyEmail" subtitleKey="auth.verifySubtitle">
      {state === 'loading' ? (
        <div className="auth-status" role="status">
          <Loader />
          <p className="auth-status__body">{resolveCopy('auth.verifyingEmail')}</p>
        </div>
      ) : null}
      {state === 'ok' ? <Alert variant="success">auth.emailVerified</Alert> : null}
      {state === 'error' ? (
        <div className="auth-status auth-status--error" role="alert">
          <h2 className="auth-status__title">{resolveCopy('auth.verifyExpiredTitle')}</h2>
          <p className="auth-status__body">{resolveCopy('auth.verifyExpiredBody')}</p>
          {error ? <p className="auth-status__detail">{error}</p> : null}
        </div>
      ) : null}
      {state !== 'loading' ? (
        <Link to={ROUTES.LOGIN} className="btn btn-primary btn-md btn--block">
          {resolveCopy('auth.signIn')}
        </Link>
      ) : null}
    </AuthCardLayout>
  );
}

export default VerifyEmailPage;