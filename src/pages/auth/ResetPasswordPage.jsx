import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AuthCardLayout from './AuthCardLayout';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput } from '@/components/forms';
import { submitPasswordReset } from '@/store/features/auth/authSlice';
import { ROUTES, PASSWORD_MIN } from '@/app/constants/app-constants';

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
    if (password.length < PASSWORD_MIN || password !== confirm) {
      setError('auth.confirmPassword');
      return;
    }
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
    <AuthCardLayout titleKey="auth.resetPassword" subtitleKey="auth.signInSubtitle">
      {error ? <Alert variant="danger">{error}</Alert> : null}
      <form className="auth-form" onSubmit={handleSubmit}>
        <TextInput
          label="auth.newPassword"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <TextInput
          label="auth.confirmPassword"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
        <Button type="submit" variant="primary" block loading={loading}>
          common.save
        </Button>
        <Link to={ROUTES.LOGIN} className="auth-form__link">
          common.back
        </Link>
      </form>
    </AuthCardLayout>
  );
}

export default ResetPasswordPage;