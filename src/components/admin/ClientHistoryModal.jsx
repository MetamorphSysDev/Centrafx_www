import { useEffect, useState } from 'react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const ibName = (nickname) => nickname || resolveCopy('clients.history.noIb');

/** Link / unlink / reassign trail for one client (§03 Admin oversight). */
function ClientHistoryModal({ client, onClose }) {
  const [rows, setRows] = useState(null);
  const { run, error } = useApiAction();

  useEffect(() => {
    if (!client) return undefined;
    let alive = true;
    setRows(null);
    run('get', `${API_ROUTES.ADMIN_CLIENTS}/${encodeURIComponent(client.user_uuid)}/ib-history`)
      .then((data) => { if (alive) setRows(Array.isArray(data) ? data : []); })
      .catch(() => { if (alive) setRows([]); });
    return () => { alive = false; };
  }, [client, run]);

  if (!client) return null;
  return (
    <Modal open title="clients.history.title" onClose={onClose}
      footer={<Button variant="primary" onClick={onClose}>common.close</Button>}>
      {error ? <Alert variant="danger">{error}</Alert> : null}
      {rows === null ? <p className="tk-muted">{resolveCopy('common.loading')}</p> : null}
      {rows && !rows.length ? <p className="tk-muted">{resolveCopy('clients.history.empty')}</p> : null}
      {rows?.length ? (
        <ul className="tk-rows">
          {rows.map((row) => (
            <li key={row.uuid} className="tk-clientrow">
              <div className="tk-clientrow__who">
                <strong>
                  {resolveCopy(`clients.history.${row.action}`, {
                    from: ibName(row.from_ib_nickname),
                    to: ibName(row.to_ib_nickname),
                  })}
                </strong>
                <span className="tk-muted tk-small">
                  {[row.actor_first_name, row.actor_last_name].filter(Boolean).join(' ')} · {formatDateTime(row.created_at)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </Modal>
  );
}

export default ClientHistoryModal;
