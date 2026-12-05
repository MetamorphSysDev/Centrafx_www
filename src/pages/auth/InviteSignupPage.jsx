import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import AuthCardLayout from './AuthCardLayout';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput } from '@/components/forms';
import { inviteSignup } from '@/store/features/auth/authSlice';
import { ROUTES } from '@/app/constants/app-constants';
import { defaultHomeRoute } from '@/utils/helpers/permissions';

function InviteSignupPage() {
  const { token } = useParams();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await dispatch(inviteSignup({ token, password, name }));
    setLoading(false);
    if (inviteSignup.rejected.match(result)) {
      setError(result.payload?.message);
      return;
    }
    const payload = result.payload;
    navigate(defaultHomeRoute(payload.actorType, payload.isAdmin));
  };

  return (
    <AuthCardLayout titleKey="auth.inviteSignup" subtitleKey="auth.signInSubtitle">
      {error ? <Alert variant="danger">{error}</Alert> : null}
      <form className="auth-form" onSubmit={handleSubmit}>
        <TextInput label="nav.clients" name="name" value={name} onChange={(e) => setName(e.target.value)} required />
        <TextInput
          label="auth.newPassword"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" variant="primary" block loading={loading}>
          common.submit
        </Button>
      </form>
    </AuthCardLayout>
  );
}

export default InviteSignupPage;