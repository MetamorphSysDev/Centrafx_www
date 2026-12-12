import { useMemo } from 'react';
import clsx from 'clsx';
import { useSignalDetail } from '@/hooks/useSignalDetail';
import LevelLadder from '@/components/signals/LevelLadder';
import SidePill from '@/components/signals/SidePill';
import { GotIt, Receipt } from '@/components/signals/SignalAck';
import { lastTakeProfitIndex, normalizeSignal } from '@/utils/signals/normalizeSignal';
import { describeUpdate } from '@/utils/signals/describeUpdate';
import { formatBeirutDateTime, formatBeirutTime, formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

/** One signal: publisher record, levels, full update history (newest first) and the seen-only "Got it". */
function SignalDetail({ signalId, canAcknowledge, onBack }) {
  const detail = useSignalDetail(signalId);
  const signal = useMemo(() => normalizeSignal(detail.signal), [detail.signal]);
  const updates = useMemo(
    () => detail.updates.map((u) => describeUpdate(u, signal?.decimals)).filter(Boolean),
    [detail.updates, signal?.decimals]
  );

  if (!signal) {
    return (
      <section className="tk-panel tk-detail">
        <p className="tk-empty">{resolveCopy(detail.error ? 'tk.desk.loadError' : 'common.loading')}</p>
        {detail.error ? (
          <button type="button" className="tk-btn tk-btn--outline tk-btn--sm" onClick={detail.reload}>
            {resolveCopy('common.tryAgain')}
          </button>
        ) : null}
      </section>
    );
  }

  const slMove = updates.find((u) => u.levelKey === 'signals.level.stopLoss');
  const notes = {};
  if (slMove) notes.sl = { text: resolveCopy('tk.level.moved', { time: formatBeirutTime(slMove.at) }) };
  if (signal.status === 'tp_reached') {
    const hitIndex = lastTakeProfitIndex(signal.takeProfits);
    const slot = hitIndex >= 0 ? hitIndex + 1 : 1;
    notes[`tp${slot}`] = { text: resolveCopy('tk.level.hit'), tone: 'buy' };
  }
  if (signal.status === 'sl_reached') notes.sl = { text: resolveCopy('tk.level.slHit'), tone: 'sell' };
  const partial = signal.remainingPortion !== null && signal.remainingPortion < 100 && signal.isLive;
  const showAck = canAcknowledge && signal.isLive;
  const ackProps = {
    receipt: detail.receipt,
    acking: detail.acking,
    onAck: detail.acknowledge,
    error: detail.ackError,
  };

  return (
    <section className="tk-panel tk-detail" aria-labelledby="tk-detail-title">
      {onBack ? (
        <button type="button" className="tk-btn tk-btn--outline tk-btn--sm tk-detail__back" onClick={onBack}>
          <span className="tk-arrow" aria-hidden="true">←</span> {resolveCopy('tk.signals.back')}
        </button>
      ) : null}
      <p className="tk-eyebrow">
        <span>{resolveCopy('tk.signals.from', { name: signal.publisher || resolveCopy('tk.strip.publisher') })}</span>
        <span className="tk-code tk-muted">#{String(signal.id).slice(0, 8)}</span>
      </p>
      <div className="tk-focus__head">
        <h2 id="tk-detail-title" className="tk-instrument">{signal.instrument}</h2>
        <SidePill signal={signal} />
        <span className="tk-status">
          {resolveCopy(`signals.status.${signal.status}`)}
          {partial ? ` · ${resolveCopy('signals.remaining', { n: signal.remainingPortion })}` : ''}
        </span>
      </div>
      <LevelLadder signal={signal} notes={notes} />
      {detail.signal?.notes ? <p className="tk-record__notes">{detail.signal.notes}</p> : null}
      <p className="tk-note">
        <span className="tk-note__icon" aria-hidden="true">i</span>
        {resolveCopy('tk.home.publisherLevels')}
      </p>
      {showAck ? <GotIt {...ackProps} /> : null}
      <Receipt receipt={detail.receipt} />

      <p className="tk-eyebrow tk-detail__history">{resolveCopy('tk.signals.history')}</p>
      <ol className="tk-timeline">
        {updates.map((u, index) => (
          <li key={u.id} className={clsx('tk-timeline__item', index === 0 && 'tk-timeline__item--newest')}>
            <time dateTime={u.at}>
              {formatBeirutTime(u.at)} <span className="tk-muted">· {formatRelativeTime(u.at)}</span>
            </time>
            <p className="tk-timeline__what">
              {resolveCopy(u.titleKey)}
              {u.from && u.to ? <span className="tnum"> · {u.from} <span className="tk-arrow" aria-hidden="true">→</span> {u.to}</span> : null}
              {u.remaining !== null && u.remaining !== undefined && !u.to ? ` · ${resolveCopy('tk.home.remaining', { n: u.remaining })}` : ''}
            </p>
            {u.message ? <p className="tk-muted">{u.message}</p> : null}
          </li>
        ))}
        <li className="tk-timeline__item">
          <time dateTime={signal.publishedAt}>{formatBeirutDateTime(signal.publishedAt)}</time>
          <p className="tk-timeline__what">{resolveCopy('tk.desk.logPublished', { type: signal.orderTypeLabel })}</p>
        </li>
      </ol>
      {showAck && !detail.receipt?.viewer_acknowledged ? <GotIt {...ackProps} sticky /> : null}
    </section>
  );
}

export default SignalDetail;
