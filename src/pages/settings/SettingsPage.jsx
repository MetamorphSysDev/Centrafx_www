import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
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
          <h3>{resolveCopy('nav.settings')}</h3>
          <p>Profile, theme, and alert preferences.</p>
        </div>
      </div>

      <div className="panel settings-panel">
        <div className="panel__body">
          <form className="desk-form" onSubmit={onSave}>
            <div className="field">
              <label htmlFor="settings-display-name">Display name</label>
              <input
                id="settings-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="name"
              />
            </div>

            <div className="field">
              <label htmlFor="settings-email">Email</label>
              <input id="settings-email" value={email} disabled />
            </div>

            <div className="field">
              <label htmlFor="settings-appearance">Appearance</label>
              <label className="desk-select">
                <select
                  id="settings-appearance"
                  value={appearance}
                  onChange={(e) => setAppearance(e.target.value)}
                >
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              className={`desk-toggle${emailAlerts ? ' is-on' : ''}`}
              onClick={() => setEmailAlerts((v) => !v)}
              aria-pressed={emailAlerts}
            >
              <div>
                <strong>Email alerts</strong>
                <div className="tiny">Signals and announcements</div>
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
                <strong>Push alerts</strong>
                <div className="tiny">Browser push when online</div>
              </div>
              <i aria-hidden="true" />
            </button>

            <button className="btn--primary" type="submit" disabled={saving}>
              {saving ? resolveCopy('common.loading') : 'Save changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
