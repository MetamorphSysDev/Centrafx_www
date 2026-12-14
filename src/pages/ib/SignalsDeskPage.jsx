import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Button from '@/components/common/Button';
import PublishedRecord, { ClientPreview } from '@/components/signals/PublishedRecord';
import { buildSignalWireText } from '@/utils/signals/previewTemplate';
import { TextInput, Textarea, SelectField } from '@/components/forms';
import { SIGNAL_INSTRUMENT_OPTIONS, SIGNAL_ORDER_TYPE_OPTIONS } from '@/app/constants/app-constants';
import { publishSignal } from '@/store/features/signals/signalsSlice';
import { normalizeSignal } from '@/utils/signals/normalizeSignal';
import { validateSignalDraft } from '@/utils/signals/validateSignalDraft';
import { resolveCopy } from '@/utils/helpers/copy';
import { clearDeskPublished, readDeskPublished, writeDeskPublished } from '@/utils/helpers/deskSession';

const EMPTY = {
  instrument: '', orderType: '', entry: '', stopLoss: '', tp1: '', tp2: '', tp3: '', expiryAt: '', notes: '',
};

function newRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `desk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const localizeOptions = (options) => options.map((o) => ({ value: o.value, label: resolveCopy(o.labelKey) }));
function serverMessage(payload) {
  return payload?.errors?.[0]?.message || payload?.message || resolveCopy('signalsDesk.error.generic');
}

function SignalsDeskPage() {
  const dispatch = useDispatch();
  const userId = useSelector((state) => state.auth.data?.actor?.uuid || state.auth.data?.actor?.id || '');
  const [draft, setDraft] = useState(EMPTY);
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState({ state: 'idle', message: '' });
  // One id per form submission: a repeated tap or network retry returns the first signal (spec §07).
  const [requestId, setRequestId] = useState(newRequestId);
  // After publishing, the desk shows the read-only record until the IB starts a new signal.
  const [publishedId, setPublishedId] = useState(null);

  useEffect(() => {
    setPublishedId(readDeskPublished(userId));
  }, [userId]);

  const { errors, payload } = useMemo(() => validateSignalDraft(draft), [draft]);
  const shownErrors = touched ? errors : {};
  const fieldError = (field) => (shownErrors[field] ? resolveCopy(shownErrors[field]) : undefined);

  const preview = useMemo(
    () =>
      normalizeSignal({
        id: 'preview',
        instrument: draft.instrument,
        order_type: draft.orderType,
        status: 'draft',
        entry_price: draft.entry,
        stop_loss: draft.stopLoss,
        take_profit: draft.tp1,
        take_profit_2: draft.tp2,
        take_profit_3: draft.tp3,
        published_at: new Date().toISOString(),
      }),
    [draft]
  );

  const onChange = (field) => (event) => {
    setDraft((current) => ({ ...current, [field]: event.target.value }));
    // After a failed publish, editing the draft starts a new idempotency key so a changed signal is not stuck to the first accept.
    if (status.state === 'error') setRequestId(newRequestId());
    if (status.state !== 'saving') setStatus({ state: 'idle', message: '' });
  };

  const onPublish = async (event) => {
    event.preventDefault();
    setTouched(true);
    if (!payload || status.state === 'saving') return;
    setStatus({ state: 'saving', message: '' });
    const result = await dispatch(publishSignal({ ...payload, publish: true, client_request_id: requestId }));
    if (publishSignal.fulfilled.match(result)) {
      setRequestId(newRequestId());
      setDraft(EMPTY);
      setTouched(false);
      setStatus({ state: 'done', message: resolveCopy('signalsDesk.published') });
      const id = result.payload?.uuid || result.payload?.id;
      if (id) {
        writeDeskPublished(userId, id);
        setPublishedId(id);
      }
    } else {
      setStatus({ state: 'error', message: serverMessage(result.payload) });
    }
  };

  const onNewSignal = () => {
    clearDeskPublished(userId);
    setPublishedId(null);
    setRequestId(newRequestId());
    setStatus({ state: 'idle', message: '' });
  };

  if (publishedId) {
    return (
      <div className="page page--desk">
        <PublishedRecord signalId={publishedId} onNewSignal={onNewSignal} />
      </div>
    );
  }

  return (
    <div className="page page--desk">
      <div className="tk-desk">
      <header className="tk-desk__head">
        <h1 className="tk-greet__title">{resolveCopy('signalsDesk.title')}</h1>
        <p className="tk-muted">{resolveCopy('signalsDesk.subtitle')}</p>
      </header>

      <div className="tk-desk__grid tk-desk__grid--compose">
        <form className="tk-panel desk-form" onSubmit={onPublish} noValidate>
          <div className="desk-form__row">
            <SelectField
              label="signalsDesk.instrument"
              value={draft.instrument}
              onChange={onChange('instrument')}
              options={localizeOptions(SIGNAL_INSTRUMENT_OPTIONS)}
              placeholder="signalsDesk.choose"
              error={fieldError('instrument')}
              required
            />
            <SelectField
              label="signalsDesk.orderType"
              value={draft.orderType}
              onChange={onChange('orderType')}
              options={localizeOptions(SIGNAL_ORDER_TYPE_OPTIONS)}
              placeholder="signalsDesk.choose"
              error={fieldError('orderType')}
              required
            />
          </div>
          <div className="desk-form__row">
            <TextInput
              label="signalsDesk.entry"
              inputMode="decimal"
              value={draft.entry}
              onChange={onChange('entry')}
              error={fieldError('entry')}
              required
            />
            <TextInput
              label="signalsDesk.stopLoss"
              inputMode="decimal"
              value={draft.stopLoss}
              onChange={onChange('stopLoss')}
              error={fieldError('stopLoss')}
              required
            />
          </div>
          <div className="desk-form__row desk-form__row--three">
            <TextInput
              label="signalsDesk.tp1"
              inputMode="decimal"
              value={draft.tp1}
              onChange={onChange('tp1')}
              error={fieldError('tp1')}
              required
            />
            <TextInput
              label="signalsDesk.tp2"
              inputMode="decimal"
              value={draft.tp2}
              onChange={onChange('tp2')}
              error={fieldError('tp2')}
            />
            <TextInput
              label="signalsDesk.tp3"
              inputMode="decimal"
              value={draft.tp3}
              onChange={onChange('tp3')}
              error={fieldError('tp3')}
            />
          </div>
          <TextInput
            label="signalsDesk.expiry"
            type="datetime-local"
            value={draft.expiryAt}
            onChange={onChange('expiryAt')}
            error={fieldError('expiryAt')}
            helpText={resolveCopy('signalsDesk.expiryHelp')}
          />
          <Textarea label="signalsDesk.notes" value={draft.notes} onChange={onChange('notes')} rows={3} />

          <div className="desk-form__actions" aria-live="polite">
            <Button type="submit" variant="primary" loading={status.state === 'saving'}>
              {resolveCopy(status.state === 'saving' ? 'signalsDesk.publishing' : 'signalsDesk.publish')}
            </Button>
            {status.state === 'done' ? <p className="desk-form__note desk-form__note--ok">{status.message}</p> : null}
            {status.state === 'error' ? (
              <p className="desk-form__note desk-form__note--error" role="alert">
                {status.message}
              </p>
            ) : null}
          </div>
        </form>

        <aside className="tk-panel tk-compose-preview" aria-label={resolveCopy('signalsDesk.preview')}>
          <p className="tk-eyebrow">{resolveCopy('tk.desk.preview')}</p>
          {preview?.instrument && preview?.entry != null && preview?.stopLoss != null && preview?.takeProfits?.[0] != null ? (
            <ClientPreview signal={preview} />
          ) : (
            <p className="tk-empty">{resolveCopy('tk.desk.previewEmpty')}</p>
          )}
          <p className="tk-eyebrow tk-delivery__preview">{resolveCopy('tk.desk.wire')}</p>
          {preview?.instrument && preview?.orderType ? (
            <p className="tk-wire">{buildSignalWireText(preview)}</p>
          ) : (
            <p className="tk-wire tk-wire--example">
              <span className="tk-wire__tag">{resolveCopy('tk.desk.wireExampleTag')}</span>
              {resolveCopy('tk.desk.wireExample')}
            </p>
          )}
          <p className="tk-muted tk-small">{resolveCopy('signalsDesk.previewNote')}</p>
        </aside>
      </div>
      </div>
    </div>
  );
}

export default SignalsDeskPage;
