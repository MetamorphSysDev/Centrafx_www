import { useEffect, useState } from 'react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { Checkbox } from '@/components/forms';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

const person = (row) => [row.first_name, row.last_name].filter(Boolean).join(' ') || row.email || '';

/**
 * Suspend an IB with their clients (§03). Lists every account that will lose access before
 * anything changes. Suspension is separate from subscription expiry.
 */
function SuspendIbModal({ ib, onClose, onDone }) {
  const [preview, setPreview] = useState(null);
  const [includeClients, setIncludeClients] = useState(true);
  const load = useApiAction();
  const save = useApiAction();
  const base = ib ? `${API_ROUTES.ADMIN_IBS}/${encodeURIComponent(ib.user_uuid)}` : '';

  useEffect(() => {
    if (!ib) return;
    setPreview(null);
    load.run('get', `${base}/suspension-preview`).then(setPreview).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ib?.user_uuid]);

  if (!ib) return null;
  const affected = preview?.affected_clients || [];
  const count = includeClients ? affected.length : 0;

  const submit = async () => {
    try {
      const result = await save.run('post', `${base}/suspend`, { include_clients: includeClients });
      onDone?.(result);
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open
      size="lg"
      title="ibs.suspend.title"
      onClose={save.busy ? undefined : onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={save.busy}>common.cancel</Button>
          <Button variant="danger" onClick={submit} loading={save.busy} disabled={!preview}>
            {resolveCopy('ibs.suspend.submit', { n: count + 1 })}
          </Button>
        </>
      }
    >
      <div className="stack">
        {load.error ? <Alert variant="danger">{load.error}</Alert> : null}
        {save.error ? <Alert variant="danger">{save.error}</Alert> : null}
        <p>{resolveCopy('ibs.suspend.intro', { name: ib.nickname || person(ib) })}</p>
        <Checkbox label="ibs.suspend.includeClients" checked={includeClients}
          onChange={(e) => setIncludeClients(e.target.checked)} />
        {!preview ? <p className="tk-muted">{resolveCopy('common.loading')}</p> : null}
        {preview && includeClients ? (
          affected.length ? (
            <>
              <p className="tk-eyebrow">{resolveCopy('ibs.suspend.affected', { n: affected.length })}</p>
              <ul className="tk-rows">
                {affected.map((row) => (
                  <li key={row.user_uuid} className="tk-clientrow">
                    <div className="tk-clientrow__who">
                      <strong>{person(row)}</strong>
                      <span className="tk-muted tk-small">{row.email || resolveCopy('clients.noLogin')}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="tk-muted">{resolveCopy('ibs.suspend.noClients')}</p>
          )
        ) : null}
        {preview?.already_suspended_clients ? (
          <p className="tk-muted tk-small">{resolveCopy('ibs.suspend.already', { n: preview.already_suspended_clients })}</p>
        ) : null}
        <p className="tk-muted tk-small">{resolveCopy('ibs.suspend.note')}</p>
      </div>
    </Modal>
  );
}

export default SuspendIbModal;
