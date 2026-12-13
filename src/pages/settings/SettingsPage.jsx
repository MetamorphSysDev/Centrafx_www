import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useLocale } from '@/i18n/useLocale';
import Button from '@/components/common/Button';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { triggerSuccessNotification, triggerErrorNotification } from '@/store/features/notificationsSlice';
import { resolveCopy } from '@/utils/helpers/copy';
import SelectField from '@/components/forms/SelectField';
import TextInput from '@/components/forms/TextInput';
import { fetchMe } from '@/store/features/auth/authSlice';
import { parseApiData } from '@/utils/helpers/api';
import {
  fetchVapidPublicKey,
  getExistingSubscription,
  getNotificationPermission,
  resolvePushStatusKey,
  subscribeToPush,
  unsubscribeFromPush,
} from '@/utils/pwa/webPush';

const ALERTS_KEY = 'centrafx.alertPrefs';

function readLegacyAlertPrefs() {
  try {
    const raw = localStorage.getItem(ALERTS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function SettingsPage() {
  const dispatch = useDispatch();
  const { actor, actorType, accessToken } = useAuth();
  const { theme, setTheme } = useTheme();
  const isIb = actorType === 'ib';
  const isClient = actorType === 'client';
  const [profile, setProfile] = useState({
    first_name: actor?.first_name || '',
    last_name: actor?.last_name || '',
    phone: actor?.phone || '',
    nickname: '',
    display_username: '',
  });
  const [initial, setInitial] = useState(null);
  const [appearance, setAppearance] = useState(theme);
  const { locale, setLocale } = useLocale();
  const [resetState, setResetState] = useState('idle');

  const sendResetLink = async () => {
    if (!actor?.email) return;
    setResetState('sending');
    try {
      await cfxApi(accessToken).post(API_ROUTES.AUTH_FORGOT_PASSWORD, { email: actor.email });
      setResetState('sent');
      dispatch(triggerSuccessNotification('settings.passwordSentToast'));
    } catch {
      setResetState('idle');
      dispatch(triggerErrorNotification('common.tryAgain'));
    }
  };
  const [inAppAlerts, setInAppAlerts] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [pushAlerts, setPushAlerts] = useState(false);
  const [pushStatusKey, setPushStatusKey] = useState('settings.pushStatus.prefOff');
  const [saving, setSaving] = useState(false);
  const [nicknameTouched, setNicknameTouched] = useState(false);

  const refreshPushStatus = async (api, prefPush) => {
    let vapidKey = '';
    let subscription = null;
    try {
      vapidKey = await fetchVapidPublicKey(api);
    } catch {
      vapidKey = '';
    }
    try {
      subscription = await getExistingSubscription();
    } catch {
      subscription = null;
    }
    setPushStatusKey(
      resolvePushStatusKey({
        permission: getNotificationPermission(),
        vapidKey,
        prefPush,
        subscription,
      })
    );
  };

  useEffect(() => {
    if (!accessToken) return undefined;
    let alive = true;
    const api = cfxApi(accessToken);

    api
      .get(API_ROUTES.PROFILE)
      .then((response) => {
        if (!alive) return;
        const data = response?.data?.data || {};
        const next = {
          first_name: data.user?.first_name || '',
          last_name: data.user?.last_name || '',
          phone: data.user?.phone || '',
          nickname: data.profile?.nickname || '',
          display_username: data.user?.display_username || '',
        };
        setProfile(next);
        setInitial(next);
      })
      .catch(() => {});

    api
      .get(API_ROUTES.NOTIFICATION_PREFERENCES)
      .then(async (response) => {
        if (!alive) return;
        const data = parseApiData(response) || {};
        const prefs = data.preferences || data;
        const legacy = readLegacyAlertPrefs();
        const push = typeof prefs.push === 'boolean' ? prefs.push : Boolean(legacy?.pushAlerts);
        const email = typeof prefs.email === 'boolean' ? prefs.email : Boolean(legacy?.emailAlerts);
        const inApp = typeof prefs.inApp === 'boolean' ? prefs.inApp : true;
        setPushAlerts(push);
        setEmailAlerts(email);
        setInAppAlerts(inApp);
        await refreshPushStatus(api, push);
        localStorage.removeItem(ALERTS_KEY);
      })
      .catch(async () => {
        if (!alive) return;
        const legacy = readLegacyAlertPrefs() || { emailAlerts: false, pushAlerts: false };
        setEmailAlerts(Boolean(legacy.emailAlerts));
        setPushAlerts(Boolean(legacy.pushAlerts));
        await refreshPushStatus(api, Boolean(legacy.pushAlerts));
      });

    return () => {
      alive = false;
    };
  }, [accessToken]);

  useEffect(() => {
    setAppearance(theme);
  }, [theme]);

  const set = (key) => (e) => setProfile((current) => ({ ...current, [key]: e.target.value }));
  const nicknameMissing = isIb && !profile.nickname.trim();

  const onSave = async (e) => {
    e.preventDefault();
    if (isIb) setNicknameTouched(true);
    if (nicknameMissing || !profile.first_name.trim()) return;
    setSaving(true);
    try {
      setTheme(appearance);
      const api = cfxApi(accessToken);

      if (accessToken) {
        await api.put(API_ROUTES.NOTIFICATION_PREFERENCES, {
          preferences: {
            inApp: inAppAlerts,
            push: pushAlerts,
            email: emailAlerts,
          },
        });

        if (pushAlerts) {
          try {
            await subscribeToPush(api);
          } catch (err) {
            if (err?.code !== 'permission_denied' && err?.code !== 'vapid_not_configured') {
              throw err;
            }
          }
        } else {
          await unsubscribeFromPush(api).catch(() => {});
        }
        await refreshPushStatus(api, pushAlerts);
      }

      const changed = !initial || Object.keys(profile).some((key) => profile[key] !== initial[key]);
      if (accessToken && changed) {
        const body = {
          first_name: profile.first_name.trim(),
          last_name: profile.last_name.trim(),
          phone: profile.phone.trim(),
          ...(isIb ? { nickname: profile.nickname.trim() } : {}),
          ...(isClient ? { display_username: profile.display_username.trim() } : {}),
        };
        await api.patch(API_ROUTES.PROFILE, body);
        setInitial(profile);
        dispatch(fetchMe());
      }

      dispatch(triggerSuccessNotification('settings.saved'));
    } catch {
      dispatch(triggerErrorNotification('common.tryAgain'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page page--settings">
      <div className="page-head">
        <div>
          <h1 className="display display--page">{resolveCopy('nav.settings')}</h1>
          <p>{resolveCopy('settings.subtitle')}</p>
        </div>
      </div>

      <form className="settings-grid" onSubmit={onSave} noValidate>
        <section className="plane settings-grid__section" aria-labelledby="settings-profile-title">
          <h2 id="settings-profile-title" className="section-head__title">{resolveCopy('settings.profile')}</h2>
          <div className="settings-grid__row">
            <TextInput label="auth.firstName" name="first_name" value={profile.first_name}
              onChange={set('first_name')} autoComplete="given-name" maxLength={80} required />
            <TextInput label="auth.lastName" name="last_name" value={profile.last_name}
              onChange={set('last_name')} autoComplete="family-name" maxLength={80} />
          </div>
          {isIb ? (
            <TextInput label="auth.nickname" name="nickname" value={profile.nickname}
              onChange={(e) => { setNicknameTouched(true); set('nickname')(e); }}
              onBlur={() => setNicknameTouched(true)}
              helpText="auth.nicknameHelp" maxLength={60} required
              error={nicknameTouched && nicknameMissing ? 'auth.nicknameRequired' : undefined} />
          ) : null}
          {isClient ? (
            <TextInput
              label="settings.displayName"
              name="display_username"
              value={profile.display_username}
              onChange={set('display_username')}
              helpText="settings.displayNameHelp"
              placeholder="settings.displayNamePlaceholder"
              maxLength={60}
            />
          ) : null}
          <TextInput label="clients.create.phone" name="phone" value={profile.phone}
            onChange={set('phone')} autoComplete="tel" maxLength={40} />
          <TextInput label="settings.email" name="email" value={actor?.email || ''} disabled
            helpText="settings.emailLocked" />
        </section>

        <section className="plane settings-grid__section" aria-labelledby="settings-prefs-title">
          <h2 id="settings-prefs-title" className="section-head__title">{resolveCopy('settings.preferences')}</h2>
          <div className="settings-grid__row">
            <SelectField
              label="settings.appearance"
              name="appearance"
              value={appearance}
              onChange={(e) => setAppearance(e.target.value)}
              options={[
                { value: 'dark', labelKey: 'settings.themeDark' },
                { value: 'light', labelKey: 'settings.themeLight' },
              ]}
            />
            <SelectField
              label="settings.language"
              name="language"
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              helpText="settings.languageHelp"
              options={[
                { value: 'en', labelKey: 'settings.languageEn' },
                { value: 'ar', labelKey: 'settings.languageAr' },
              ]}
            />
          </div>
        </section>

        <section className="plane settings-grid__section" aria-labelledby="settings-security-title">
          <h2 id="settings-security-title" className="section-head__title">{resolveCopy('settings.security')}</h2>
          <p className="tiny">{resolveCopy('settings.passwordHelp', { email: actor?.email || '' })}</p>
          <div>
            <Button type="button" variant="secondary" size="sm" loading={resetState === 'sending'} disabled={!actor?.email || resetState === 'sent'} onClick={sendResetLink}>
              {resolveCopy(resetState === 'sent' ? 'settings.passwordSent' : 'settings.passwordSend')}
            </Button>
          </div>
        </section>

        <section className="plane settings-grid__section" aria-labelledby="settings-alerts-title">
          <h2 id="settings-alerts-title" className="section-head__title">{resolveCopy('settings.alerts')}</h2>
          <button
            type="button"
            className={`desk-toggle${inAppAlerts ? ' is-on' : ''}`}
            onClick={() => setInAppAlerts((v) => !v)}
            aria-pressed={inAppAlerts}
          >
            <div>
              <strong>{resolveCopy('settings.inAppAlerts')}</strong>
              <div className="tiny">{resolveCopy('settings.inAppAlertsHelp')}</div>
            </div>
            <i aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`desk-toggle${emailAlerts ? ' is-on' : ''}`}
            onClick={() => setEmailAlerts((v) => !v)}
            aria-pressed={emailAlerts}
          >
            <div>
              <strong>{resolveCopy('settings.emailAlerts')}</strong>
              <div className="tiny">{resolveCopy('settings.emailAlertsHelp')}</div>
            </div>
            <i aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`desk-toggle${pushAlerts ? ' is-on' : ''}`}
            onClick={() => setPushAlerts((v) => !v)}
            aria-pressed={pushAlerts}
          >
            <div>
              <strong>{resolveCopy('settings.pushAlerts')}</strong>
              <div className="tiny">{resolveCopy('settings.pushAlertsHelp')}</div>
            </div>
            <i aria-hidden="true" />
          </button>
          <p className="tiny settings-push-status" role="status">
            {resolveCopy(
              !pushAlerts
                ? 'settings.pushStatus.prefOff'
                : pushStatusKey === 'settings.pushStatus.prefOff'
                  ? 'settings.pushStatus.needSubscribe'
                  : pushStatusKey
            )}
          </p>
        </section>

        <div className="settings-grid__actions">
          <Button type="submit" variant="primary" loading={saving}>
            {resolveCopy(saving ? 'common.loading' : 'settings.save')}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default SettingsPage;
