import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import Alert from '@/components/common/Alert';
import Button from '@/components/common/Button';
import { TextInput, Textarea, SelectField, Checkbox, FileDropzone } from '@/components/forms';
import {
  NOTIFICATION_AUDIENCE,
  NOTIFICATION_CHANNEL,
  NOTIFICATION_IMAGE_ACCEPT,
  NOTIFICATION_IMAGE_MAX_BYTES,
  NOTIFICATION_PRIMARY_ROLE,
  NOTIFICATION_TYPE,
} from '@/app/constants/app-constants';
import {
  createSystemNotification,
  uploadNotificationImage,
  clearLastUpload,
} from '@/store/features/systemNotifications/systemNotificationsSlice';
import { resolveCopy } from '@/utils/helpers/copy';

const AUDIENCE_OPTIONS = [
  { value: NOTIFICATION_AUDIENCE.ALL, labelKey: 'systemNotifications.audience.all' },
  { value: NOTIFICATION_AUDIENCE.ROLE, labelKey: 'systemNotifications.audience.role' },
];

const ROLE_OPTIONS = [
  { value: NOTIFICATION_PRIMARY_ROLE.CLIENT, labelKey: 'nav.clients' },
  { value: NOTIFICATION_PRIMARY_ROLE.IB, labelKey: 'nav.ib' },
  { value: NOTIFICATION_PRIMARY_ROLE.STAFF, labelKey: 'users.roleStaff' },
  { value: NOTIFICATION_PRIMARY_ROLE.ADMIN, labelKey: 'users.roleAdmin' },
  { value: NOTIFICATION_PRIMARY_ROLE.SIGNAL_PROVIDER, labelKey: 'nav.signalsDesk' },
];

const INITIAL = {
  title: '',
  body: '',
  audience: NOTIFICATION_AUDIENCE.ALL,
  primaryRole: NOTIFICATION_PRIMARY_ROLE.CLIENT,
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
  const previewGenerationRef = useRef(0);
  const localPreviewRef = useRef(null);

  useEffect(() => {
    localPreviewRef.current = localPreview;
  }, [localPreview]);

  useEffect(() => {
    return () => {
      if (localPreviewRef.current) URL.revokeObjectURL(localPreviewRef.current);
    };
  }, []);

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

  const revokeLocalPreview = () => {
    if (localPreviewRef.current) URL.revokeObjectURL(localPreviewRef.current);
    localPreviewRef.current = null;
    setLocalPreview(null);
  };

  const onFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    const generation = ++previewGenerationRef.current;
    revokeLocalPreview();
    const preview = URL.createObjectURL(file);
    localPreviewRef.current = preview;
    setLocalPreview(preview);
    const result = await dispatch(uploadNotificationImage(file));
    if (previewGenerationRef.current !== generation) {
      URL.revokeObjectURL(preview);
      return;
    }
    if (uploadNotificationImage.rejected.match(result)) {
      URL.revokeObjectURL(preview);
      localPreviewRef.current = null;
      setLocalPreview(null);
      return;
    }
    if (uploadNotificationImage.fulfilled.match(result)) {
      URL.revokeObjectURL(preview);
      localPreviewRef.current = null;
      setLocalPreview(null);
    }
  };

  const onClearImage = () => {
    previewGenerationRef.current += 1;
    revokeLocalPreview();
    dispatch(clearLastUpload());
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = 'common.required';
    if (uploading) next.image = 'uploads.uploading';
    if (uploadError) next.image = 'systemNotifications.uploadFailed';
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }

    try {
      await dispatch(
        createSystemNotification({
          title: form.title.trim(),
          body: form.body.trim(),
          imageUrl: lastUpload?.url || undefined,
          audience: form.audience,
          primaryRole:
            form.audience === NOTIFICATION_AUDIENCE.ROLE ? form.primaryRole : undefined,
          channels: form.push
            ? [NOTIFICATION_CHANNEL.IN_APP, NOTIFICATION_CHANNEL.PUSH]
            : [NOTIFICATION_CHANNEL.IN_APP],
          type: NOTIFICATION_TYPE.SYSTEM,
        })
      ).unwrap();
      previewGenerationRef.current += 1;
      setForm(INITIAL);
      setErrors({});
      revokeLocalPreview();
      dispatch(clearLastUpload());
    } catch {
      // createError is set by the slice
    }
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
          {form.audience === NOTIFICATION_AUDIENCE.ROLE ? (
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
