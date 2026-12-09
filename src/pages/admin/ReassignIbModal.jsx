import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import { SearchInput, SelectField } from '@/components/forms';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { triggerSuccessNotification } from '@/store/features/notificationsSlice';
import { parsePaginatedResponse } from '@/utils/helpers/api';
import { resolveCopy } from '@/utils/helpers/copy';

const SEARCH_PAGE_SIZE = 20;

function useDirectorySearch(url, token, enabled) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [debounced]);

  useEffect(() => {
    if (!enabled || !token) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    cfxApi(token)
      .get(url, {
        params: { search: debounced, page, pageSize: SEARCH_PAGE_SIZE },
        signal: controller.signal,
      })
      .then((response) => {
        const parsed = parsePaginatedResponse(response);
        const batch = parsed.items || [];
        setTotal(parsed.total || 0);
        setRows((current) => (page === 1 ? batch : [...current, ...batch]));
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setLoading(false);
        setError('common.error');
      });
    return () => controller.abort();
  }, [url, token, enabled, debounced, page]);

  return {
    query,
    setQuery,
    rows,
    total,
    loading,
    error,
    hasMore: rows.length < total,
    loadMore: () => setPage((current) => current + 1),
  };
}

const fullName = (row) =>
  [row.first_name, row.last_name].filter(Boolean).join(' ') || row.display_name || row.email || '';

export const ibLabel = (ib) => {
  const person = [ib.first_name, ib.last_name].filter(Boolean).join(' ');
  if (ib.nickname && person) return `${ib.nickname} (${person})`;
  return ib.nickname || person || ib.email || '';
};

function ReassignIbModal({ open, onClose, initialClient = null, onDone }) {
  const dispatch = useDispatch();
  const accessToken = useSelector((state) => state.auth.data?.accessToken);
  const seedUuid = initialClient?.user_uuid || '';
  const [clientUuid, setClientUuid] = useState(seedUuid);
  const [ibUuid, setIbUuid] = useState('');
  const [pickedClient, setPickedClient] = useState(initialClient);
  const [pickedIb, setPickedIb] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const clients = useDirectorySearch(API_ROUTES.ADMIN_CLIENTS, accessToken, open);
  const ibs = useDirectorySearch(API_ROUTES.ADMIN_IBS, accessToken, open);

  useEffect(() => {
    if (!open) return;
    setClientUuid(initialClient?.user_uuid || '');
    setPickedClient(initialClient || null);
    setIbUuid('');
    setPickedIb(null);
    setError(null);
  }, [open, initialClient]);

  const clientOptions = useMemo(() => {
    const rows = clients.rows.some((row) => row.user_uuid === pickedClient?.user_uuid) || !pickedClient
      ? clients.rows
      : [pickedClient, ...clients.rows];
    return rows.map((row) => ({ value: row.user_uuid, label: `${fullName(row)} · ${row.email || ''}` }));
  }, [clients.rows, pickedClient]);
  const ibOptions = useMemo(() => {
    const rows = ibs.rows.some((row) => row.user_uuid === pickedIb?.user_uuid) || !pickedIb
      ? ibs.rows
      : [pickedIb, ...ibs.rows];
    return rows.map((ib) => ({ value: ib.user_uuid, label: ibLabel(ib) }));
  }, [ibs.rows, pickedIb]);
  const selectedClient = pickedClient?.user_uuid === clientUuid
    ? pickedClient
    : clients.rows.find((row) => row.user_uuid === clientUuid);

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
      setError('clients.reassignSameIb');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const path = `${API_ROUTES.ADMIN_CLIENTS}/${encodeURIComponent(clientUuid)}/reassign-ib`;
      await cfxApi(accessToken).post(path, { ib_user_uuid: ibUuid });
      dispatch(triggerSuccessNotification('clients.reassignDone'));
      if (typeof onDone === 'function') onDone();
      setSaving(false);
      setIbUuid('');
      onClose?.();
    } catch {
      setSaving(false);
      setError('common.error');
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
        {clients.error ? <Alert variant="danger">{clients.error}</Alert> : null}
        <SearchInput
          label="clients.reassignSearchClient"
          name="clientSearch"
          value={clients.query}
          onChange={(event) => clients.setQuery(event.target.value)}
          placeholder="clients.reassignSearchClient"
        />
        <SelectField
          label="clients.reassignClient"
          name="client"
          value={clientUuid}
          onChange={(event) => {
            const next = event.target.value;
            setClientUuid(next);
            setPickedClient(clients.rows.find((row) => row.user_uuid === next) || pickedClient);
          }}
          options={clientOptions}
          placeholder="clients.reassignSelectClient"
          required
        />
        {clients.hasMore ? (
          <Button type="button" variant="ghost" onClick={clients.loadMore} loading={clients.loading}>
            clients.reassignMore
          </Button>
        ) : null}
        {!clients.loading && clients.query && !clients.rows.length ? (
          <p className="tk-muted tk-small">{resolveCopy('clients.reassignNoMatches')}</p>
        ) : null}
        {ibs.error ? <Alert variant="danger">{ibs.error}</Alert> : null}
        <SearchInput
          label="clients.reassignSearchIb"
          name="ibSearch"
          value={ibs.query}
          onChange={(event) => ibs.setQuery(event.target.value)}
          placeholder="clients.reassignSearchIb"
        />
        <SelectField
          label="clients.reassignTarget"
          name="ib"
          value={ibUuid}
          onChange={(event) => {
            const next = event.target.value;
            setIbUuid(next);
            setPickedIb(ibs.rows.find((row) => row.user_uuid === next) || pickedIb);
          }}
          options={ibOptions}
          placeholder="clients.reassignSelectIb"
          required
        />
        {ibs.hasMore ? (
          <Button type="button" variant="ghost" onClick={ibs.loadMore} loading={ibs.loading}>
            clients.reassignMore
          </Button>
        ) : null}
        {!ibs.loading && ibs.query && !ibs.rows.length ? (
          <p className="tk-muted tk-small">{resolveCopy('clients.reassignNoMatches')}</p>
        ) : null}
      </form>
    </Modal>
  );
}

export default ReassignIbModal;
