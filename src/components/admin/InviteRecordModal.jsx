import { useEffect, useState } from 'react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput } from '@/components/forms';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

/** Sends the registration link that turns a manual client record into a login. */
function InviteRecordModal({ client, onClose, onDone }) {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const { run, busy, error, setError } = useApiAction();

  useEffect(() => {
    setEmail('');
    setResult(null);
    setError(null);
  }, [client?.user_uuid, setError]);

  if (!client) return null;

  const submit = async (event) => {
    event.preventDefault();
    try {
      const data = await run('post', `${API_ROUTES.ADMIN_CLIENTS}/${encodeURIComponent(client.user_uuid)}/invite`, { email });
      setResult(data);
      onDone?.();
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open
      title="clients.invite.title"
      onClose={busy ? undefined : onClose}
      footer={
        result ? (
          <Button variant="primary" onClick={onClose}>common.close</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={busy}>common.cancel</Button>
            <Button type="submit" form="invite-record-form" variant="primary" loading={busy} disabled={!email.trim()}>
              clients.invite.submit
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div className="stack">
          <Alert variant="success">{resolveCopy(result.email_sent ? 'clients.invite.sent' : 'clients.invite.notSent')}</Alert>
          <TextInput label="clients.invite.link" name="link" value={result.register_url || ''} readOnly onFocus={(e) => e.target.select()} />
        </div>
      ) : (
        <form id="invite-record-form" className="stack" onSubmit={submit}>
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <p>{resolveCopy('clients.invite.help', { name: client.name || '' })}</p>
          <TextInput label="clients.create.email" name="email" type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} required />
        </form>
      )}
    </Modal>
  );
}

export default InviteRecordModal;
