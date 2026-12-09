import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import CopyField from '@/components/clients/CopyField';
import { TextInput, SelectField, Textarea } from '@/components/forms';
import { useApiAction } from '@/hooks/useApiAction';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { API_ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { fetchAdminIbs } from '@/store/features/adminIbs/adminIbsSlice';
import { ibLabel } from '@/pages/admin/ReassignIbModal';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const EMPTY = { invite_role: 'client', email: '', first_name: '', last_name: '', ib_user_uuid: '', note: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Organization invitation (§01): Staff/Admin invite IBs and staff; Admin can invite a client
 * already assigned to a selected IB. The role and IB come from the invitation and the
 * registrant cannot change them.
 */
function CreateInvitationModal({ open, initialRole = 'client', onClose, onCreated }) {
  const dispatch = useDispatch();
  const { actor, isAdmin } = useAuth();
  const { hasPermission } = usePermission();
  const ibs = useSelector((state) => state.adminIbs.items || []);
  const [form, setForm] = useState({ ...EMPTY, invite_role: initialRole });
  const [created, setCreated] = useState(null);
  const { run, busy, error } = useApiAction();
  const admin = isAdmin || actor?.primary_role === 'admin';

  const allowedRoles = useMemo(
    () => (admin ? ['client', 'ib', 'staff', 'signal_provider', 'admin'] : ['client', 'ib']),
    [admin]
  );

  useEffect(() => {
    if (open) {
      const role = allowedRoles.includes(initialRole) ? initialRole : 'client';
      setForm({ ...EMPTY, invite_role: role });
      setCreated(null);
      if (hasPermission(DATA_PERMISSIONS.IB_LIST)) dispatch(fetchAdminIbs({ pageSize: 100 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialRole, allowedRoles]);

  const roleOptions = useMemo(
    () => allowedRoles.map((role) => ({ value: role, label: resolveCopy(`users.role.${role}`) })),
    [allowedRoles]
  );

  const ibOptions = useMemo(
    () => ibs.filter((ib) => (ib.account_status || 'active') === 'active').map((ib) => ({ value: ib.user_uuid, label: ibLabel(ib) })),
    [ibs]
  );

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const isClient = form.invite_role === 'client';
  const emailOk = EMAIL_RE.test(form.email.trim());
  const canSubmit = emailOk && form.first_name.trim() && (!isClient || form.ib_user_uuid);

  const close = () => {
    if (busy) return;
    onClose?.();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    const metadata = { first_name: form.first_name.trim(), last_name: form.last_name.trim() };
    if (form.note.trim()) metadata.note = form.note.trim();
    try {
      const result = await run('post', API_ROUTES.ADMIN_INVITATIONS, {
        email: form.email.trim().toLowerCase(),
        invite_role: form.invite_role,
        ib_user_uuid: isClient ? form.ib_user_uuid : undefined,
        metadata,
      });
      setCreated(result);
      onCreated?.(result);
    } catch {
      /* error shown from hook */
    }
  };

  return (
    <Modal
      open={open}
      title="invitations.create.title"
      onClose={close}
      footer={
        created ? (
          <>
            <Button variant="ghost" onClick={() => { setForm({ ...EMPTY, invite_role: form.invite_role }); setCreated(null); }}>
              invitations.create.another
            </Button>
            <Button variant="primary" onClick={close}>common.close</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={close} disabled={busy}>common.cancel</Button>
            <Button type="submit" form="create-invitation-form" variant="primary" loading={busy} disabled={!canSubmit}>
              invitations.create.submit
            </Button>
          </>
        )
      }
    >
      {created ? (
        <div className="stack">
          <Alert variant="success">
            {resolveCopy(created.email_sent ? 'invitations.create.sent' : 'invitations.create.notSent', { email: created.email })}
          </Alert>
          {created.register_url ? <CopyField label={resolveCopy('invitations.create.link')} value={created.register_url} /> : null}
          {created.expires_at ? (
            <p className="tk-muted tk-small">{resolveCopy('invitations.create.expires', { date: formatDateTime(created.expires_at) })}</p>
          ) : null}
        </div>
      ) : (
        <form id="create-invitation-form" className="stack" onSubmit={submit} noValidate>
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <p className="tk-muted">{resolveCopy('invitations.create.help')}</p>
          <SelectField label="invitations.create.role" name="invite_role" value={form.invite_role}
            onChange={set('invite_role')} options={roleOptions} required />
          {isClient ? (
            <SelectField label="invitations.create.ib" name="ib_user_uuid" value={form.ib_user_uuid}
              onChange={set('ib_user_uuid')} options={ibOptions} placeholder="invitations.create.pickIb" required />
          ) : null}
          <TextInput label="clients.create.firstName" name="first_name" value={form.first_name} onChange={set('first_name')} required />
          <TextInput label="clients.create.lastName" name="last_name" value={form.last_name} onChange={set('last_name')} />
          <TextInput label="clients.create.email" name="email" type="email" value={form.email} onChange={set('email')} required
            error={form.email && !emailOk ? 'invitations.create.badEmail' : undefined} />
          <Textarea label="invitations.create.note" name="note" value={form.note} onChange={set('note')} rows={2} maxLength={280} />
          <p className="tk-muted tk-small">{resolveCopy('invitations.create.lockNote')}</p>
        </form>
      )}
    </Modal>
  );
}

export default CreateInvitationModal;
