import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import clsx from 'clsx';
import { useSignalDetail } from '@/hooks/useSignalDetail';
import LevelGrid from '@/components/signals/LevelGrid';
import SidePill from '@/components/signals/SidePill';
import SignalActionsPanel from '@/components/signals/SignalActionsPanel';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { parsePaginatedResponse } from '@/utils/helpers/api';
import { normalizeSignal } from '@/utils/signals/normalizeSignal';
import { describeUpdate } from '@/utils/signals/describeUpdate';
import { formatBeirutDateTime, formatBeirutDay, formatBeirutTime, isSameBeirutDay } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function useOtherLiveSignals(excludeId) {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    let alive = true;
    cfxApi(token)
      .get(API_ROUTES.SIGNALS, { params: { page: 1, pageSize: 20 } })
      .then((response) => {
        if (!alive) return;
        const parsed = parsePaginatedResponse(response);
        const rows = (parsed?.items || []).map(normalizeSignal);
        setItems(rows.filter((s) => s && s.isLive && s.id !== excludeId).slice(0, 4));
        setError(null);
      })
      .catch(() => {
        if (alive) setError('tk.desk.otherError');
      });
    return () => {
      alive = false;
    };
  }, [token, excludeId, attempt]);

  return { items, error, retry: () => setAttempt((n) => n + 1) };
}

/** The client's view of a signal, as delivered. Shown to the IB as a preview. */
export function ClientPreview({ signal }) {
  return (
    <div className="tk-preview" aria-label={resolveCopy('tk.desk.preview')}>
      <div className="tk-preview__head">
        <strong>{signal.instrument}</strong>
        <SidePill signal={signal} />
      </div>
      <LevelGrid signal={signal} size="sm" />
      <p className="tk-muted tk-small">
        {resolveCopy('signals.publishedBy', { name: signal.publisher || resolveCopy('tk.strip.publisher') })} ·{' '}
        {formatBeirutDateTime(signal.publishedAt)}
      </p>
    </div>
  );
}

/** Read-only record of a just-published signal with counts-only delivery. */
function PublishedRecord({ signalId, onNewSignal }) {
  const detail = useSignalDetail(signalId);
  const signal = useMemo(() => normalizeSignal(detail.signal), [detail.signal]);
  const updates = useMemo(
    () => detail.updates.map((u) => describeUpdate(u, signal?.decimals)).filter(Boolean),
    [detail.updates, signal?.decimals]
  );
  const others = useOtherLiveSignals(signalId);
  const receipt = detail.receipt;

  if (!signal) {
    return (
      <section className="tk-panel tk-record">
        <p className="tk-empty">{resolveCopy(detail.error ? 'tk.desk.loadError' : 'common.loading')}</p>
        {detail.error ? (
          <div className="tk-form__actions">
            <button type="button" className="tk-btn tk-btn--outline" onClick={detail.reload}>
              {resolveCopy('common.tryAgain')}
            </button>
            <button type="button" className="tk-btn tk-btn--primary" onClick={onNewSignal}>
              {resolveCopy('tk.desk.newSignal')}
            </button>
          </div>
        ) : null}
      </section>
    );
  }

  const waiting = receipt ? Math.max(0, receipt.recipients - receipt.acknowledged) : null;
  const ref = String(signal.id).slice(0, 8);

  return (
    <div className="tk-desk">
      <header className="tk-desk__head">
        <h1 className="tk-greet__title">{resolveCopy('tk.desk.titlePublished')}</h1>
        <p className="tk-muted tk-small">
          <span className="tk-code">#{ref}</span> · {formatBeirutDateTime(signal.publishedAt)}
        </p>
      </header>

      <div className="tk-desk__grid">
        <section className="tk-panel tk-record" aria-labelledby="tk-record-title">
          <p className="tk-eyebrow">{resolveCopy('tk.desk.readOnly')}</p>
          <div className="tk-focus__head">
            <h2 id="tk-record-title" className="tk-instrument">{signal.instrument}</h2>
            <SidePill signal={signal} />
            <span className="tk-status">{resolveCopy(`signals.status.${signal.status}`)}</span>
          </div>
          <LevelGrid signal={signal} />
          {signal.expiryAt ? (
            <p className="tk-muted tk-small">
              {resolveCopy('signalsDesk.expiry')}: {formatBeirutDateTime(signal.expiryAt)}
            </p>
          ) : null}
          {detail.signal?.notes ? <p className="tk-record__notes">{detail.signal.notes}</p> : null}
          <p className="tk-muted">{resolveCopy('tk.desk.publishedAsShown')}</p>
          <button type="button" className="tk-btn tk-btn--primary tk-btn--block" onClick={onNewSignal}>
            <span aria-hidden="true">+</span> {resolveCopy('tk.desk.newSignal')}
          </button>
          <p className="tk-note">
            <span className="tk-note__icon" aria-hidden="true">i</span>
            {resolveCopy('tk.desk.noLivePrices')}
          </p>
        </section>

        <SignalActionsPanel
          signalId={signal.id}
          status={signal.status}
          orderType={signal.orderType}
          entry={signal.entry}
          stopLoss={signal.stopLoss}
          takeProfits={signal.takeProfits}
          onDone={detail.reload}
        />

        <section className="tk-panel tk-delivery" aria-labelledby="tk-delivery-title">
          <p className="tk-eyebrow" id="tk-delivery-title">{resolveCopy('tk.desk.delivery')}</p>
          <dl className="tk-metrics">
            <div>
              <dt>{resolveCopy('tk.receipt.recipientsLabel')}</dt>
              <dd className="tnum">{receipt ? receipt.recipients : '—'}</dd>
            </div>
            <div>
              <dt>{resolveCopy('tk.receipt.gotItLabel')}</dt>
              <dd className="tnum">{receipt ? receipt.acknowledged : '—'}</dd>
            </div>
            <div className={clsx(waiting > 0 && 'tk-metrics--warn')}>
              <dt>{resolveCopy('tk.receipt.waitingLabel')}</dt>
              <dd className="tnum">{waiting ?? '—'}</dd>
            </div>
          </dl>
          <p className="tk-muted tk-small">{resolveCopy('tk.desk.gotItMeans')}</p>
          <p className="tk-eyebrow tk-delivery__preview">{resolveCopy('tk.desk.preview')}</p>
          <ClientPreview signal={signal} />
        </section>

        <section className="tk-panel">
          <p className="tk-eyebrow">{resolveCopy('tk.desk.log')}</p>
          <ul className="tk-rows">
            {updates.map((u) => (
              <li key={u.id} className="tk-row">
                <time dateTime={u.at}>{formatBeirutTime(u.at)}</time>
                <span className="tk-row__main">
                  {resolveCopy(u.titleKey)}
                  {u.from && u.to ? <span className="tnum"> · {u.from} <span className="tk-arrow" aria-hidden="true">→</span> {u.to}</span> : null}
                  {u.message ? ` · ${u.message}` : ''}
                </span>
              </li>
            ))}
            <li className="tk-row">
              <time dateTime={signal.publishedAt}>{formatBeirutTime(signal.publishedAt)}</time>
              <span className="tk-row__main">{resolveCopy('tk.desk.logPublished', { type: signal.orderTypeLabel })}</span>
              <span className="tk-chip tk-chip--accent">{resolveCopy('tk.desk.published')}</span>
            </li>
          </ul>
        </section>

        <section className="tk-panel">
          <p className="tk-eyebrow">{resolveCopy('tk.desk.otherLive')}</p>
          {others.error ? (
            <div className="tk-form__actions">
              <p className="tk-alert tk-alert--danger" role="alert">{resolveCopy(others.error)}</p>
              <button type="button" className="tk-btn tk-btn--outline tk-btn--sm" onClick={others.retry}>
                {resolveCopy('common.tryAgain')}
              </button>
            </div>
          ) : others.items.length ? (
            <ul className="tk-rows">
              {others.items.map((s) => (
                <li key={s.id} className="tk-row">
                  <time dateTime={s.publishedAt}>{isSameBeirutDay(s.publishedAt) ? formatBeirutTime(s.publishedAt) : formatBeirutDay(s.publishedAt)}</time>
                  <span className="tk-row__main">
                    <strong>{s.instrument}</strong> <SidePill signal={s} />
                  </span>
                  <span className="tk-chip tk-chip--neutral">{resolveCopy(`signals.status.${s.status}`)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tk-empty">{resolveCopy('tk.desk.noOtherLive')}</p>
          )}
        </section>
      </div>
    </div>
  );
}

export default PublishedRecord;
