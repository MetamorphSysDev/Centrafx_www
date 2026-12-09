import { useState } from 'react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput } from '@/components/forms';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';

/** The IB nickname shows under "Your IB", in community chat and on their publications. */
function EditNicknameModal({ ib, onClose, onDone }) {
  const [nickname, setNickname] = useState(ib?.nickname || '');
  const { run, busy, error } = useApiAction();
  if (!ib) return null;
  const valid = nickname.trim().length >= 1 && nickname.trim().length <= 60;

  const submit = async (event) => {
    event.preventDefault();
    try {
      await run('patch', `${API_ROUTES.ADMIN_IBS}/${encodeURIComponent(ib.user_uuid)}`, { nickname: nickname.trim() });
      onDone?.();
      onClose?.();
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open
      title="ibs.nickname.title"
      onClose={busy ? undefined : onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>common.cancel</Button>
          <Button type="submit" form="nickname-form" variant="primary" loading={busy} disabled={!valid}>common.save</Button>
        </>
      }
    >
      <form id="nickname-form" className="stack" onSubmit={submit}>
        {error ? <Alert variant="danger">{error}</Alert> : null}
        <TextInput label="ibs.nickname.label" name="nickname" value={nickname} maxLength={60}
          onChange={(e) => setNickname(e.target.value)} required helpText="ibs.nickname.help" />
      </form>
    </Modal>
  );
}

export default EditNicknameModal;
