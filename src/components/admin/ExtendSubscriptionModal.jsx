import { useEffect, useState } from 'react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { TextInput } from '@/components/forms';
import { useApiAction } from '@/hooks/useApiAction';
import { API_ROUTES } from '@/app/constants/app-constants';
import { formatDate } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

/** Extend an IB subscription and show the revised expiry (§03, §10). */
function ExtendSubscriptionModal({ ib, onClose, onDone }) {
  const [days, setDays] = useState('30');
  const [result, setResult] = useState(null);
  const { run, busy, error, setError } = useApiAction();

  useEffect(() => {
    setDays('30');
    setResult(null);
    setError(null);
  }, [ib?.user_uuid, setError]);

  if (!ib) return null;
  const valid = Number(days) >= 1 && Number(days) <= 3650;

  const submit = async (event) => {
    event.preventDefault();
    try {
      const data = await run('post', `${API_ROUTES.ADMIN_SUBSCRIPTIONS}/extend`, { user_uuid: ib.user_uuid, days: Number(days) });
      setResult(data);
      onDone?.();
    } catch {
      /* shown below */
    }
  };

  const current = ib.subscription_ends_at ? formatDate(ib.subscription_ends_at) : resolveCopy('ibs.sub.none');

  return (
    <Modal
      open
      title="ibs.extend.title"
      onClose={busy ? undefined : onClose}
      footer={
        result ? (
          <Button variant="primary" onClick={onClose}>common.close</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={busy}>common.cancel</Button>
            <Button type="submit" form="extend-sub-form" variant="primary" loading={busy} disabled={!valid}>
              ibs.extend.submit
            </Button>
          </>
        )
      }
    >
      {result ? (
        <Alert variant="success">
          {resolveCopy('ibs.extend.done', { date: formatDate(result.subscription_ends_at) })}
        </Alert>
      ) : (
        <form id="extend-sub-form" className="stack" onSubmit={submit}>
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <p>{resolveCopy('ibs.extend.current', { name: ib.nickname || ib.name || '', date: current })}</p>
          <TextInput label="ibs.extend.days" name="days" type="number" min="1" max="3650" value={days}
            onChange={(e) => setDays(e.target.value)} required helpText="ibs.extend.help" />
        </form>
      )}
    </Modal>
  );
}

export default ExtendSubscriptionModal;
