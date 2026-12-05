import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { TextInput, Toggle } from '@/components/forms';
import { fetchSettings, saveSettings } from '@/store/features/settings/settingsSlice';
import { triggerSuccessNotification } from '@/store/features/notificationsSlice';

function SettingsPage() {
  const dispatch = useDispatch();
  const { data, loading } = useSelector((state) => state.settings);
  const [form, setForm] = useState({ displayName: '', emailAlerts: true, pushAlerts: false });

  useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);

  useEffect(() => {
    if (data) {
      setForm((prev) => ({ ...prev, ...data }));
    }
  }, [data]);

  const onSave = async (e) => {
    e.preventDefault();
    const result = await dispatch(saveSettings(form));
    if (saveSettings.fulfilled.match(result)) {
      dispatch(triggerSuccessNotification('common.save'));
    }
  };

  return (
    <div className="page">
      <PageHeader title="nav.settings" />
      <form className="card settings-form" onSubmit={onSave}>
        <TextInput
          label="nav.clients"
          name="displayName"
          value={form.displayName || ''}
          onChange={(e) => setForm({ ...form, displayName: e.target.value })}
        />
        <Toggle
          label="nav.notifications"
          checked={Boolean(form.emailAlerts)}
          onChange={(e) => setForm({ ...form, emailAlerts: e.target.checked })}
        />
        <Toggle
          label="community.send"
          checked={Boolean(form.pushAlerts)}
          onChange={(e) => setForm({ ...form, pushAlerts: e.target.checked })}
        />
        <Button type="submit" variant="primary" loading={loading}>
          common.save
        </Button>
      </form>
    </div>
  );
}

export default SettingsPage;