import { useState } from 'react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput, SelectField, Textarea } from '@/components/forms';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';
import { ibLabel } from '@/pages/admin/ReassignIbModal';
import { resolveCopy } from '@/utils/helpers/copy';

const EMPTY = { first_name: '', last_name: '', email: '', phone: '', assigned_ib_user_uuid: '', notes: '' };

/**
 * Organization creates a client record (§03). Without an email the record cannot sign in;
 * with one, an invitation link is emailed and shown here to copy.
 */
function CreateClientModal({ open, ibs = [], onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [created, setCreated] = useState(null);
  const { run, busy, error } = useApiAction();
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const close = () => {
    if (busy) return;
    setForm(EMPTY);
    setCreated(null);
    onClose?.();
  };

  const submit = async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(Object.entries(form).filter(([, value]) => String(value).trim() !== ''));
    try {
      const result = await run('post', API_ROUTES.ADMIN_CLIENTS, body);
      setCreated(result);
      onCreated?.(result);
    } catch {
      /* error shown from hook */
    }
  };

  const link = created?.invitation?.register_url;

  return (
    <Modal
      open={open}
      title="clients.create.title"
      onClose={close}
      footer={
        created ? (
          <Button variant="primary" onClick={close}>common.close</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={close} disabled={busy}>common.cancel</Button>
            <Button type="submit" form="create-client-form" variant="primary" loading={busy}
              disabled={!form.first_name.trim() || !form.last_name.trim()}>
              clients.create.submit
            </Button>
          </>
        )
      }
    >
      {created ? (
        <div className="stack">
          <Alert variant="success">{resolveCopy(link ? 'clients.create.doneInvited' : 'clients.create.doneRecord')}</Alert>
          {link ? (
            <TextInput label="clients.invite.link" name="link" value={link} readOnly onFocus={(e) => e.target.select()} />
          ) : null}
        </div>
      ) : (
        <form id="create-client-form" className="stack" onSubmit={submit}>
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <p className="tk-muted tk-small">{resolveCopy('clients.create.help')}</p>
          <TextInput label="clients.create.firstName" name="first_name" value={form.first_name} onChange={set('first_name')} required />
          <TextInput label="clients.create.lastName" name="last_name" value={form.last_name} onChange={set('last_name')} required />
          <TextInput label="clients.create.email" name="email" type="email" value={form.email} onChange={set('email')}
            helpText="clients.create.emailHelp" />
          <TextInput label="clients.create.phone" name="phone" value={form.phone} onChange={set('phone')} />
          <SelectField label="clients.col.ib" name="assigned_ib_user_uuid" value={form.assigned_ib_user_uuid}
            onChange={set('assigned_ib_user_uuid')} placeholder="clients.create.noIb"
            options={ibs.filter((ib) => ib.account_status === 'active').map((ib) => ({ value: ib.user_uuid, label: ibLabel(ib) }))} />
          <Textarea label="clients.create.notes" name="notes" value={form.notes} onChange={set('notes')} rows={3} />
        </form>
      )}
    </Modal>
  );
}

export default CreateClientModal;
