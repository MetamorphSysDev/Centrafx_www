import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import Alert from '@/components/common/Alert';
import Button from '@/components/common/Button';
import { TextInput, Textarea, SelectField, Checkbox, FileDropzone } from '@/components/forms';
import {
  NOTIFICATION_IMAGE_ACCEPT,
  NOTIFICATION_IMAGE_MAX_BYTES,
} from '@/app/constants/app-constants';
import {
  createSystemNotification,
  uploadNotificationImage,
  clearLastUpload,
} from '@/store/features/systemNotifications/systemNotificationsSlice';
import { resolveCopy } from '@/utils/helpers/copy';

const AUDIENCE_OPTIONS = [
  { value: 'all', labelKey: 'systemNotifications.audience.all' },
  { value: 'role', labelKey: 'systemNotifications.audience.role' },
];

const ROLE_OPTIONS = [
  { value: 'client', labelKey: 'nav.clients' },
  { value: 'ib', labelKey: 'nav.ib' },
  { value: 'staff', labelKey: 'users.roleStaff' },
  { value: 'admin', labelKey: 'users.roleAdmin' },
  { value: 'signal_provider', labelKey: 'nav.signalsDesk' },
];

const INITIAL = {
  title: '',
  body: '',
  audience: 'all',
  primaryRole: 'client',
  push: false,
};

function SystemNotificationsPage() {
  const dispatch = useDispatch();
  const {
    creating,
    uploading,
    createError,
    uploadError,
    lastCreateResult,
    lastUpload,
  } = useSelector((state) => state.systemNotifications);
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [localPreview, setLocalPreview] = useState(null);

  const onChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const previewImage = useMemo(
    () => lastUpload?.url || localPreview || null,
    [lastUpload, localPreview]
  );

  const onFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    if (localPreview) URL.revokeObjectURL(localPreview);
    setLocalPreview(URL.createObjectURL(file));
    await dispatch(uploadNotificationImage(file));
  };

  const onClearImage = () => {
    if (localPreview) URL.revokeObjectURL(localPreview);
    setLocalPreview(null);
    dispatch(clearLastUpload());
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = 'common.required';
    if (uploading) next.image = 'uploads.uploading';
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }

    // Handshake: image already uploaded → post notification with managed URL
    await dispatch(
      createSystemNotification({
        title: form.title.trim(),
        body: form.body.trim(),
        imageUrl: lastUpload?.url || undefined,
        audience: form.audience,
        primaryRole: form.audience === 'role' ? form.primaryRole : undefined,
        channels: form.push ? ['in_app', 'push'] : ['in_app'],
        type: 'system',
      })
    );
  };

  const successMessage = lastCreateResult
    ? lastCreateResult.stub
      ? resolveCopy('systemNotifications.stub')
      : resolveCopy('systemNotifications.sent').replace(
          '{count}',
          String(lastCreateResult.recipients ?? lastCreateResult.enqueued ?? 0)
        )
    : null;

  return (
    <div className="page page--form">
      <PageHeader
        title="systemNotifications.title"
        subtitle="systemNotifications.subtitle"
      />

      {createError ? <Alert variant="danger">{createError}</Alert> : null}
      {uploadError ? <Alert variant="danger">{uploadError}</Alert> : null}
      {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

      <div className="system-notification-layout">
        <form className="card page__section form" onSubmit={handleSubmit}>
          <TextInput
            label="systemNotifications.fields.title"
            name="title"
            value={form.title}
            onChange={onChange}
            required
            error={errors.title}
          />
          <Textarea
            label="systemNotifications.fields.body"
            name="body"
            value={form.body}
            onChange={onChange}
            rows={5}
          />

          <div className="form-field">
            <div className="form-field__label-row">
              <span className="form-field__label">
                {resolveCopy('systemNotifications.fields.image')}
              </span>
            </div>
            <FileDropzone
              label={uploading ? 'uploads.uploading' : 'uploads.dropHint'}
              helpText="systemNotifications.fields.imageHelp"
              accept={NOTIFICATION_IMAGE_ACCEPT}
              maxSize={NOTIFICATION_IMAGE_MAX_BYTES}
              onFiles={onFiles}
              previewUrl={previewImage}
              onClear={onClearImage}
              disabled={uploading || creating}
              error={errors.image}
            />
          </div>

          <SelectField
            label="systemNotifications.fields.audience"
            name="audience"
            value={form.audience}
            onChange={onChange}
            options={AUDIENCE_OPTIONS}
          />
          {form.audience === 'role' ? (
            <SelectField
              label="systemNotifications.fields.role"
              name="primaryRole"
              value={form.primaryRole}
              onChange={onChange}
              options={ROLE_OPTIONS}
            />
          ) : null}
          <Checkbox
            label="systemNotifications.fields.push"
            name="push"
            checked={form.push}
            onChange={onChange}
          />
          <div className="form-actions">
            <Button type="submit" variant="primary" loading={creating || uploading}>
              systemNotifications.send
            </Button>
          </div>
        </form>

        <aside
          className="card page__section system-notification-preview"
          aria-label={resolveCopy('systemNotifications.preview')}
        >
          <h2 className="system-notification-preview__title">
            {resolveCopy('systemNotifications.preview')}
          </h2>
          <article className="notification-card">
            {previewImage ? (
              <img src={previewImage} alt="" className="notification-card__image" />
            ) : null}
            <div className="notification-card__body">
              <strong>
                {form.title.trim() || resolveCopy('systemNotifications.fields.title')}
              </strong>
              <p>{form.body.trim() || resolveCopy('systemNotifications.fields.body')}</p>
            </div>
          </article>
        </aside>
      </div>
    </div>
  );
}

export default SystemNotificationsPage;
