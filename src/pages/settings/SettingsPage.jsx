import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import Button from '@/components/common/Button';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { triggerSuccessNotification, triggerErrorNotification } from '@/store/features/notificationsSlice';
import { resolveCopy } from '@/utils/helpers/copy';

const ALERTS_KEY = 'centrafx.alertPrefs';

function readAlertPrefs() {
  try {
    const raw = localStorage.getItem(ALERTS_KEY);
    if (!raw) return { emailAlerts: true, pushAlerts: false };
    return { emailAlerts: true, pushAlerts: false, ...JSON.parse(raw) };
  } catch {
    return { emailAlerts: true, pushAlerts: false };
  }
}

function SettingsPage() {
  const dispatch = useDispatch();
  const { actor, accessToken } = useAuth();
  const { theme, setTheme } = useTheme();
  const [displayName, setDisplayName] = useState(actor?.name || '');
  const [email] = useState(actor?.email || '');
  const [appearance, setAppearance] = useState(theme);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [pushAlerts, setPushAlerts] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const prefs = readAlertPrefs();
    setEmailAlerts(Boolean(prefs.emailAlerts));
    setPushAlerts(Boolean(prefs.pushAlerts));
  }, []);

  useEffect(() => {
    setDisplayName(actor?.name || '');
  }, [actor?.name]);

  useEffect(() => {
    setAppearance(theme);
  }, [theme]);

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      setTheme(appearance);
      localStorage.setItem(
        ALERTS_KEY,
        JSON.stringify({ emailAlerts, pushAlerts })
      );

      if (accessToken && displayName.trim() && displayName.trim() !== actor?.name) {
        const api = cfxApi(accessToken);
        await api.patch(API_ROUTES.PROFILE, { displayName: displayName.trim(), name: displayName.trim() });
      }

      dispatch(triggerSuccessNotification('common.save'));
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

      <form className="settings-grid" onSubmit={onSave}>
        <section className="plane settings-grid__section" aria-labelledby="settings-profile-title">
          <h2 id="settings-profile-title" className="section-head__title">{resolveCopy('settings.profile')}</h2>
          <div className="field">
            <label htmlFor="settings-display-name">{resolveCopy('settings.displayName')}</label>
            <input
              id="settings-display-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={actor?.name || resolveCopy('settings.displayNamePlaceholder')}
              autoComplete="name"
              maxLength={80}
            />
          </div>

          <div className="field">
            <label htmlFor="settings-email">{resolveCopy('settings.email')}</label>
            <input id="settings-email" value={email} disabled />
          </div>

          <div className="field">
            <label htmlFor="settings-appearance">{resolveCopy('settings.appearance')}</label>
            <label className="desk-select">
              <select
                id="settings-appearance"
                value={appearance}
                onChange={(e) => setAppearance(e.target.value)}
              >
                <option value="dark">{resolveCopy('settings.themeDark')}</option>
                <option value="light">{resolveCopy('settings.themeLight')}</option>
              </select>
            </label>
          </div>
        </section>

        <section className="plane settings-grid__section" aria-labelledby="settings-alerts-title">
          <h2 id="settings-alerts-title" className="section-head__title">{resolveCopy('settings.alerts')}</h2>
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
