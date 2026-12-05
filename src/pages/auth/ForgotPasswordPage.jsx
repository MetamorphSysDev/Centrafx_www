import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import AuthCardLayout from './AuthCardLayout';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput } from '@/components/forms';
import { requestPasswordReset } from '@/store/features/auth/authSlice';
import { ROUTES } from '@/app/constants/app-constants';

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await dispatch(requestPasswordReset({ email }));
    setLoading(false);
    if (requestPasswordReset.rejected.match(result)) {
      setError(result.payload?.message);
      return;
    }
    setSent(true);
  };

  return (
    <AuthCardLayout titleKey="auth.forgotPassword" subtitleKey="auth.signInSubtitle">
      {sent ? <Alert variant="success">common.submit</Alert> : null}
      {error ? <Alert variant="danger">{error}</Alert> : null}
      <form className="auth-form" onSubmit={handleSubmit}>
        <TextInput
          label="common.email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Button type="submit" variant="primary" block loading={loading}>
          common.submit
        </Button>
        <Link to={ROUTES.LOGIN} className="auth-form__link">
          common.back
        </Link>
      </form>
    </AuthCardLayout>
  );
}

export default ForgotPasswordPage;