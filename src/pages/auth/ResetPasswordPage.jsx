import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AuthCardLayout from './AuthCardLayout';
import PasswordInput from './PasswordInput';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { submitPasswordReset } from '@/store/features/auth/authSlice';
import { ROUTES, PASSWORD_MIN } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

function ResetPasswordPage() {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < PASSWORD_MIN) {
      setError('auth.passwordTooShort');
      return;
    }
    if (password !== confirm) {
      setError('auth.passwordMismatch');
      return;
    }
    setError(null);
    setLoading(true);
    const result = await dispatch(submitPasswordReset({ token, password }));
    setLoading(false);
    if (submitPasswordReset.rejected.match(result)) {
      setError(result.payload?.message);
      return;
    }
    navigate(ROUTES.LOGIN);
  };

  return (
    <AuthCardLayout titleKey="auth.resetPassword" subtitleKey="auth.resetSubtitle">
      {error ? <Alert variant="danger">{error}</Alert> : null}
      <form className="auth-form" onSubmit={handleSubmit}>
        <PasswordInput
          label="auth.newPassword"
          name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          helpText="auth.passwordHelp"
          minLength={PASSWORD_MIN}
          required
          hideRequiredMark
        />
        <PasswordInput
          label="auth.confirmPassword"
          name="confirmPassword"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
          hideRequiredMark
        />
        <Button type="submit" variant="primary" block loading={loading}>
          auth.updatePassword
        </Button>
        <Link to={ROUTES.LOGIN} className="auth-form__link auth-form__link--back">
          {resolveCopy('auth.backToSignIn')}
        </Link>
      </form>
    </AuthCardLayout>
  );
}

export default ResetPasswordPage;
