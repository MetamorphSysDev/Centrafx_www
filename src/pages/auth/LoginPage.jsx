import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import AuthCardLayout from './AuthCardLayout';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput, Toggle } from '@/components/forms';
import { authLogin } from '@/store/features/auth/authSlice';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/app/constants/app-constants';
import { defaultHomeRoute } from '@/utils/helpers/permissions';
import { resolveCopy } from '@/utils/helpers/copy';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await dispatch(authLogin({ email, password, rememberMe }));
    if (authLogin.fulfilled.match(result)) {
      const payload = result.payload;
      navigate(defaultHomeRoute(payload.actorType, payload.isAdmin));
    }
  };

  return (
    <AuthCardLayout titleKey="auth.signIn" subtitleKey="auth.signInSubtitle">
      {error ? <Alert variant="danger">{error}</Alert> : null}
      <form className="auth-form" onSubmit={handleSubmit}>
        <TextInput
          label="common.email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="common.email"
          required
          hideRequiredMark
          autoComplete="email"
        />
        <TextInput
          label="common.password"
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="common.password"
          required
          hideRequiredMark
          autoComplete="current-password"
          labelAside={
            <Link to={ROUTES.FORGOT_PASSWORD} className="auth-form__link">
              {resolveCopy('auth.forgotPassword')}
            </Link>
          }
        />
        <Toggle
          label="auth.rememberMe"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
        />
        <Button type="submit" variant="primary" block loading={loading}>
          auth.signIn
        </Button>
      </form>
    </AuthCardLayout>
  );
}

export default LoginPage;