import { useState } from 'react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput, Checkbox } from '@/components/forms';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';

const isHttps = (value) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

/** Add or edit one of the IB's brokers and its external affiliation/signup link (§03). */
function BrokerFormModal({ broker = null, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: broker?.name || '',
    affiliation_url: broker?.affiliation_url || broker?.website_url || '',
    is_active: broker ? broker.is_active !== false : true,
  });
  const { run, busy, error } = useApiAction();
  const linkOk = !form.affiliation_url || isHttps(form.affiliation_url.trim());
  const valid = form.name.trim() && linkOk;

  const submit = async (event) => {
    event.preventDefault();
    const body = { name: form.name.trim(), affiliation_url: form.affiliation_url.trim() || null, is_active: form.is_active };
    try {
      if (broker) await run('patch', `${API_ROUTES.IB_BROKERS}/${encodeURIComponent(broker.uuid)}`, body);
      else await run('post', API_ROUTES.IB_BROKERS, body);
      onSaved?.();
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open
      title={broker ? 'brokers.form.editTitle' : 'brokers.form.title'}
      onClose={busy ? undefined : onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>common.cancel</Button>
          <Button type="submit" form="broker-form" variant="primary" loading={busy} disabled={!valid}>common.save</Button>
        </>
      }
    >
      <form id="broker-form" className="stack" onSubmit={submit}>
        {error ? <Alert variant="danger">{error}</Alert> : null}
        <TextInput label="brokers.form.name" name="name" value={form.name} maxLength={120}
          onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))} required />
        <TextInput label="brokers.col.link" name="affiliation_url" type="url" value={form.affiliation_url}
          placeholder="https://"
          onChange={(e) => setForm((c) => ({ ...c, affiliation_url: e.target.value }))}
          error={linkOk ? undefined : 'brokers.form.httpsOnly'} helpText="brokers.form.linkHelp" />
        {broker ? (
          <Checkbox label="brokers.form.active" checked={form.is_active}
            onChange={(e) => setForm((c) => ({ ...c, is_active: e.target.checked }))} />
        ) : null}
      </form>
    </Modal>
  );
}

export default BrokerFormModal;
