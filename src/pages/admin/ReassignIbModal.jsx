import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { SelectField } from '@/components/forms';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { triggerSuccessNotification } from '@/store/features/notificationsSlice';
import { fetchClients } from '@/store/features/clients/clientsSlice';
import { resolveCopy } from '@/utils/helpers/copy';

const fullName = (row) =>
  [row.first_name, row.last_name].filter(Boolean).join(' ') || row.display_name || row.email || '';

export const ibLabel = (ib) => {
  const person = [ib.first_name, ib.last_name].filter(Boolean).join(' ');
  if (ib.nickname && person) return `${ib.nickname} (${person})`;
  return ib.nickname || person || ib.email || '';
};

function ReassignIbModal({ open, onClose, clients = [], ibs = [], initialClientUuid = '' }) {
  const dispatch = useDispatch();
  const accessToken = useSelector((state) => state.auth.data?.accessToken);
  const [clientUuid, setClientUuid] = useState(initialClientUuid);
  const [ibUuid, setIbUuid] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const clientOptions = useMemo(
    () => clients.map((row) => ({ value: row.user_uuid, label: `${fullName(row)} · ${row.email || ''}` })),
    [clients]
  );
  const ibOptions = useMemo(() => ibs.map((ib) => ({ value: ib.user_uuid, label: ibLabel(ib) })), [ibs]);
  const selectedClient = clients.find((row) => row.user_uuid === clientUuid);

  const close = () => {
    if (saving) return;
    setError(null);
    setIbUuid('');
    onClose?.();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!clientUuid || !ibUuid) return;
    if (selectedClient?.assigned_ib_user_uuid === ibUuid) {
      setError(resolveCopy('clients.reassignSameIb'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const path = `${API_ROUTES.ADMIN_CLIENTS}/${encodeURIComponent(clientUuid)}/reassign-ib`;
      await cfxApi(accessToken).post(path, { ib_user_uuid: ibUuid });
      dispatch(triggerSuccessNotification('clients.reassignDone'));
      dispatch(fetchClients({}));
      setSaving(false);
      setIbUuid('');
      onClose?.();
    } catch (err) {
      setSaving(false);
      setError(err?.message || resolveCopy('common.error'));
    }
  };

  return (
    <Modal
      open={open}
      title="clients.reassignTitle"
      onClose={close}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={saving}>
            common.cancel
          </Button>
          <Button
            type="submit"
            form="reassign-ib-form"
            variant="primary"
            loading={saving}
            disabled={!clientUuid || !ibUuid}
          >
            clients.reassignSubmit
          </Button>
        </>
      }
    >
      <form id="reassign-ib-form" className="reassign-form" onSubmit={submit}>
        {error ? <Alert variant="danger">{error}</Alert> : null}
        <SelectField
          label="clients.reassignClient"
          name="client"
          value={clientUuid}
          onChange={(e) => setClientUuid(e.target.value)}
          options={clientOptions}
          placeholder="clients.reassignSelectClient"
          required
        />
        <SelectField
          label="clients.reassignTarget"
          name="ib"
          value={ibUuid}
          onChange={(e) => setIbUuid(e.target.value)}
          options={ibOptions}
          placeholder="clients.reassignSelectIb"
          required
        />
      </form>
    </Modal>
  );
}

export default ReassignIbModal;
