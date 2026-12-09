import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthCardLayout from './AuthCardLayout';
import PasswordInput from './PasswordInput';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput, Toggle } from '@/components/forms';
import { authLogin } from '@/store/features/auth/authSlice';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/app/constants/app-constants';
import { defaultHomeRoute } from '@/utils/helpers/permissions';
import { resolveCopy } from '@/utils/helpers/copy';

const LOGIN_NOTICES = new Set(['auth.accountCreated', 'auth.accountCreatedNoEmail']);

function LoginPage() {
  const location = useLocation();
  const notice = LOGIN_NOTICES.has(location.state?.notice) ? location.state.notice : null;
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
      {notice && !error ? <Alert variant="success">{notice}</Alert> : null}
      {error ? <Alert variant="danger">{error}</Alert> : null}
      <form className="auth-form" onSubmit={handleSubmit}>
        <TextInput
          label="common.email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="auth.emailPlaceholder"
          required
          hideRequiredMark
          autoComplete="email"
        />
        <div className="auth-form__group">
          <PasswordInput
            label="common.password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            hideRequiredMark
            autoComplete="current-password"
          />
          <Link to={ROUTES.FORGOT_PASSWORD} className="auth-form__link auth-form__link--inline">
            {resolveCopy('auth.forgotPassword')}
          </Link>
        </div>
        <Toggle
          className="auth-form__remember"
          label="auth.rememberMe"
          name="rememberMe"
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
