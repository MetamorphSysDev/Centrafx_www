import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import AuthCardLayout from './AuthCardLayout';
import PasswordInput from './PasswordInput';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput } from '@/components/forms';
import { inviteSignup } from '@/store/features/auth/authSlice';
import { API_ROUTES, PASSWORD_MIN, ROUTES } from '@/app/constants/app-constants';
import { cfxApi } from '@/utils/api/clients';
import { parseApiData } from '@/utils/helpers/api';
import { formatBeirutDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const INITIAL_FORM = { email: '', firstName: '', lastName: '', nickname: '', password: '' };

/** What the token says before the form is shown: pending | expired | revoked | accepted | invalid. */
function useInvitationPreview(token) {
  const [preview, setPreview] = useState({ status: token ? 'loading' : 'missing' });
  useEffect(() => {
    if (!token) return undefined;
    let alive = true;
    cfxApi()
      .post(API_ROUTES.AUTH_INVITATION_PREVIEW, { token })
      .then((response) => alive && setPreview(parseApiData(response) || { status: 'invalid' }))
      // If the preview can't load, still let them try: the register call validates the token itself.
      .catch(() => alive && setPreview({ status: 'unknown' }));
    return () => {
      alive = false;
    };
  }, [token]);
  return preview;
}

function InviteAside({ preview }) {
  if (!preview.ib_nickname) return null;
  return (
    <div className="auth-invite-card">
      <span className="tk-avatar" aria-hidden="true">{preview.ib_nickname.slice(0, 1).toUpperCase()}</span>
      <div>
        <p className="auth-invite-card__who">{resolveCopy('tk.join.invitedBy', { name: preview.ib_nickname })}</p>
        {preview.expires_at ? (
          <p className="auth-invite-card__when">{resolveCopy('tk.join.until', { at: formatBeirutDateTime(preview.expires_at) })}</p>
        ) : null}
      </div>
    </div>
  );
}

function ClosedInvite({ status }) {
  return (
    <div className="auth-closed" role="status">
      <p className="tk-alert tk-alert--warn">{resolveCopy(`tk.join.closed.${status}`)}</p>
      <p className="tk-muted">{resolveCopy(status === 'accepted' ? 'tk.join.signInInstead' : 'tk.join.askIb')}</p>
      <Link className="tk-btn tk-btn--primary tk-btn--block" to={ROUTES.LOGIN}>
        {resolveCopy('tk.join.toLogin')}
      </Link>
    </div>
  );
}

function InviteSignupPage() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const pathToken = params.token || '';
  const queryToken = searchParams.get('token') || '';

  useEffect(() => {
    if (pathToken || !queryToken) return;
    navigate(`/invite/${encodeURIComponent(queryToken)}`, { replace: true });
  }, [pathToken, queryToken, navigate]);

  const token = pathToken;
  const preview = useInvitationPreview(token);
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  // The invitation's own email wins over the URL parameter; it must match exactly to register.
  useEffect(() => {
    if (!preview.email) return;
    setForm((prev) => ({
      ...prev,
      email: preview.email,
      // Names the IB typed are a starting point; the client can change them.
      firstName: prev.firstName || preview.first_name || '',
      lastName: prev.lastName || preview.last_name || '',
    }));
  }, [preview.email, preview.first_name, preview.last_name]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // IB signup also asks for the public nickname (§01): shown under "Your IB", in chat and on publications.
  const isIbInvite = preview.invite_role === 'ib';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isIbInvite && !String(form.nickname || '').trim()) {
      setError('auth.nicknameRequired');
      return;
    }
    if (form.password.length < PASSWORD_MIN) {
      setError('auth.passwordTooShort');
      return;
    }
    setError(null);
    setLoading(true);
    const result = await dispatch(
      inviteSignup({
        token,
        email: form.email.trim(),
        password: form.password,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        nickname: isIbInvite ? form.nickname.trim() : undefined,
      })
    );
    setLoading(false);
    if (inviteSignup.rejected.match(result)) {
      setError(result.payload?.message);
      return;
    }
    // Say plainly when the verification email could not be sent, instead of promising a link.
    const emailSent = result.payload?.email_sent !== false;
    navigate(ROUTES.LOGIN, { replace: true, state: { notice: emailSent ? 'auth.accountCreated' : 'auth.accountCreatedNoEmail' } });
  };

  const redirecting = !pathToken && Boolean(queryToken);
  const closed = ['expired', 'revoked', 'accepted', 'invalid'].includes(preview.status);
  const title = preview.ib_nickname ? resolveCopy('tk.join.title', { name: preview.ib_nickname }) : null;

  return (
    <AuthCardLayout
      titleKey="auth.inviteSignup"
      subtitleKey="auth.inviteSubtitle"
      title={title}
      subtitle={preview.ib_nickname ? resolveCopy('tk.join.subtitle') : null}
      aside={<InviteAside preview={preview} />}
    >
      {redirecting || preview.status === 'loading' ? <p className="tk-empty">{resolveCopy('common.loading')}</p> : null}
      {!redirecting && preview.status === 'missing' ? (
        <>
          <Alert variant="warning">auth.inviteMissingToken</Alert>
          <Link to={ROUTES.LOGIN} className="auth-form__link auth-form__link--back">
            {resolveCopy('auth.backToSignIn')}
          </Link>
        </>
      ) : null}
      {!redirecting && closed ? (
        <ClosedInvite status={preview.status} />
      ) : !redirecting && preview.status !== 'loading' && preview.status !== 'missing' ? (
        <>
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <form className="auth-form" onSubmit={handleSubmit}>
            <TextInput
              label="common.email"
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              placeholder="auth.emailPlaceholder"
              helpText={preview.email ? 'tk.join.emailLocked' : 'auth.inviteEmailHelp'}
              autoComplete="email"
              readOnly={!!preview.email}
              required
              hideRequiredMark
            />
            <div className="auth-form__row">
              <TextInput
                label="auth.firstName"
                name="firstName"
                value={form.firstName}
                onChange={onChange}
                autoComplete="given-name"
                required
                hideRequiredMark
              />
              <TextInput
                label="auth.lastName"
                name="lastName"
                value={form.lastName}
                onChange={onChange}
                autoComplete="family-name"
                required
                hideRequiredMark
              />
            </div>
            {isIbInvite ? (
              <TextInput
                label="auth.nickname"
                name="nickname"
                value={form.nickname || ''}
                onChange={onChange}
                helpText="auth.nicknameHelp"
                maxLength={60}
                required
                hideRequiredMark
              />
            ) : null}
            <PasswordInput
              label="common.password"
              name="password"
              value={form.password}
              onChange={onChange}
              autoComplete="new-password"
              helpText="auth.passwordHelp"
              minLength={PASSWORD_MIN}
              required
              hideRequiredMark
            />
            <p className="tk-note">
              <span className="tk-note__icon" aria-hidden="true">i</span>
              {resolveCopy(isIbInvite ? 'tk.join.privacyIb' : 'tk.join.privacy')}
            </p>
            <Button type="submit" variant="primary" block loading={loading} disabled={!token || preview.status === 'loading'}>
              auth.createAccount
            </Button>
          </form>
        </>
      ) : null}
    </AuthCardLayout>
  );
}

export default InviteSignupPage;
