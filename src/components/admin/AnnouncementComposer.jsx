import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput, Textarea, SelectField, Checkbox, FileDropzone } from '@/components/forms';
import { useApiAction } from '@/hooks/useApiAction';
import { useAuth } from '@/hooks/useAuth';
import { cfxApi } from '@/utils/api/clients';
import {
  API_ROUTES,
  NOTIFICATION_IMAGE_ACCEPT,
  NOTIFICATION_IMAGE_MAX_BYTES,
  UPLOAD_CATEGORY,
} from '@/app/constants/app-constants';
import { parsePaginatedResponse } from '@/utils/helpers/api';
import { ibLabel } from '@/pages/admin/ReassignIbModal';
import { resolveCopy } from '@/utils/helpers/copy';
import { safeAssetUrl } from '@/utils/helpers/url';

/** Admin targeting choices (§04). An IB's audience is fixed to their own clients by the server. */
const ADMIN_AUDIENCES = ['one_ib', 'one_ib_and_clients', 'all_ibs', 'all_ibs_and_clients'];
const TARGETED = ['one_ib', 'one_ib_and_clients'];

const EMPTY = { title: '', body: '', audience: 'all_ibs_and_clients', target_ib_user_uuid: '', is_pinned: false, banner_url: '' };

/**
 * Create or edit an announcement. Shows the audience, whether clients are included and the
 * recipient count before publishing. Audience can only change while unpublished.
 */
function AnnouncementComposer({ open, announcement = null, onClose, onSaved }) {
  const { actor } = useAuth();
  const token = useSelector((state) => state.auth.data?.accessToken);
  const isIb = actor?.primary_role === 'ib';
  const editing = Boolean(announcement);
  const audienceLocked = isIb || (editing && Boolean(announcement.published_at));
  const [form, setForm] = useState(EMPTY);
  const [ibs, setIbs] = useState([]);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const save = useApiAction();
  const previewCall = useApiAction();

  useEffect(() => {
    if (!open) return;
    setForm(
      announcement
        ? {
            title: announcement.title || '',
            body: announcement.body || '',
            audience: announcement.audience || 'all_ibs_and_clients',
            target_ib_user_uuid: announcement.target_ib_user_uuid || '',
            is_pinned: Boolean(announcement.is_pinned),
            banner_url: safeAssetUrl(announcement.banner_url) || '',
          }
        : EMPTY
    );
    setPreview(null);
    save.setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, announcement?.uuid]);

  useEffect(() => {
    if (!open || isIb || !token) return;
    cfxApi(token)
      .get(API_ROUTES.ADMIN_IBS, { params: { pageSize: 100, account_status: 'active' } })
      .then((response) => setIbs(parsePaginatedResponse(response).items))
      .catch(() => setIbs([]));
  }, [open, isIb, token]);

  // Live recipient preview whenever the audience changes.
  useEffect(() => {
    if (!open) return undefined;
    if (!isIb && TARGETED.includes(form.audience) && !form.target_ib_user_uuid) {
      setPreview(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      previewCall
        .run('post', `${API_ROUTES.ADMIN_ANNOUNCEMENTS}/preview`, {
          audience: form.audience,
          target_ib_user_uuid: TARGETED.includes(form.audience) ? form.target_ib_user_uuid : undefined,
        })
        .then(setPreview)
        .catch(() => setPreview(null));
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isIb, form.audience, form.target_ib_user_uuid]);

  const set = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const uploadBanner = async ([file]) => {
    if (!file) return;
    if (file.size > NOTIFICATION_IMAGE_MAX_BYTES) {
      setUploadError('systemNotifications.uploadFailed');
      return;
    }
    setUploading(true);
    setUploadError(null);
    try {
      const data = new FormData();
      data.append('file', file);
      data.append('category', UPLOAD_CATEGORY.IMAGE);
      const response = await cfxApi(token).post(API_ROUTES.UPLOADS, data);
      setForm((current) => ({ ...current, banner_url: safeAssetUrl(response.data?.data?.url) || '' }));
    } catch (err) {
      setUploadError(err?.message || 'common.error');
    }
    setUploading(false);
  };

  const submit = async (publish) => {
    const body = {
      title: form.title.trim(),
      body: form.body.trim(),
      is_pinned: form.is_pinned,
      banner_url: safeAssetUrl(form.banner_url) || null,
    };
    if (!audienceLocked) {
      body.audience = form.audience;
      body.target_ib_user_uuid = TARGETED.includes(form.audience) ? form.target_ib_user_uuid : null;
    }
    try {
      if (editing) {
        await save.run('patch', `${API_ROUTES.ADMIN_ANNOUNCEMENTS}/${encodeURIComponent(announcement.uuid)}`, body);
        if (publish && !announcement.published_at) {
          await save.run('post', `${API_ROUTES.ADMIN_ANNOUNCEMENTS}/${encodeURIComponent(announcement.uuid)}/publish`);
        }
      } else {
        await save.run('post', API_ROUTES.ADMIN_ANNOUNCEMENTS, { ...body, publish });
      }
      onSaved?.(publish);
    } catch {
      /* shown below */
    }
  };

  const valid =
    form.title.trim() && form.body.trim() &&
    (isIb || audienceLocked || !TARGETED.includes(form.audience) || form.target_ib_user_uuid);
  const alreadyPublished = editing && Boolean(announcement.published_at);
  const previewText = preview
    ? resolveCopy(preview.include_clients ? 'announcements.preview.withClients' : 'announcements.preview.noClients', {
        n: preview.recipient_count,
        audience: resolveCopy(`announcements.audience.${preview.audience}`),
        ib: preview.target_ib?.nickname || preview.target_ib?.name || '',
      })
    : null;

  return (
    <Modal
      open={open}
      size="lg"
      title={editing ? 'announcements.compose.editTitle' : 'announcements.compose.title'}
      onClose={save.busy ? undefined : onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={save.busy}>common.cancel</Button>
          {!alreadyPublished ? (
            <Button variant="secondary" onClick={() => submit(false)} loading={save.busy} disabled={!valid || uploading}>
              announcements.compose.saveDraft
            </Button>
          ) : null}
          <Button variant="primary" onClick={() => submit(!alreadyPublished)} loading={save.busy} disabled={!valid || uploading}>
            {alreadyPublished ? 'common.save' : 'announcements.compose.publish'}
          </Button>
        </>
      }
    >
      <div className="stack">
        {save.error ? <Alert variant="danger">{save.error}</Alert> : null}
        <TextInput label="announcements.col.title" name="title" value={form.title} onChange={set('title')} maxLength={200} required />
        <Textarea label="announcements.compose.body" name="body" value={form.body} onChange={set('body')} rows={6} required />
        {isIb ? (
          <p className="tk-muted tk-small">{resolveCopy('announcements.compose.ibAudience')}</p>
        ) : (
          <>
            <SelectField label="announcements.col.audience" name="audience" value={form.audience} onChange={set('audience')}
              disabled={audienceLocked}
              options={ADMIN_AUDIENCES.map((id) => ({ value: id, labelKey: `announcements.audience.${id}` }))} />
            {TARGETED.includes(form.audience) ? (
              <SelectField label="announcements.compose.targetIb" name="target_ib_user_uuid" value={form.target_ib_user_uuid}
                onChange={set('target_ib_user_uuid')} disabled={audienceLocked} placeholder="clients.reassignSelectIb"
                options={ibs.map((ib) => ({ value: ib.user_uuid, label: ibLabel(ib) }))} required />
            ) : null}
            {audienceLocked ? <p className="tk-muted tk-small">{resolveCopy('announcements.compose.audienceLocked')}</p> : null}
          </>
        )}
        {previewText ? <Alert variant="info">{previewText}</Alert> : null}
        {previewCall.error ? <Alert variant="danger">{previewCall.error}</Alert> : null}
        <Checkbox label="announcements.compose.pin" checked={form.is_pinned} onChange={set('is_pinned')} />
        {uploadError ? <Alert variant="danger">{uploadError}</Alert> : null}
        <FileDropzone
          onFiles={uploadBanner}
          accept={NOTIFICATION_IMAGE_ACCEPT}
          maxSize={NOTIFICATION_IMAGE_MAX_BYTES}
          label={uploading ? 'uploads.uploading' : 'announcements.compose.banner'}
          previewUrl={safeAssetUrl(form.banner_url) || null}
          onClear={() => setForm((current) => ({ ...current, banner_url: '' }))}
          disabled={uploading || save.busy}
        />
      </div>
    </Modal>
  );
}

export default AnnouncementComposer;
