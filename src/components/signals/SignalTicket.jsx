import clsx from 'clsx';
import { formatBeirutDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { formatSignalPrice } from '@/utils/signals/normalizeSignal';
import { buildSignalWireText } from '@/utils/signals/previewTemplate';

const STATUS_TONE = {
  active: 'buy',
  pending: 'warning',
  partially_closed: 'info',
  tp_reached: 'buy',
  sl_reached: 'sell',
  expired: 'muted',
  cancelled: 'muted',
  fully_closed: 'muted',
  closed: 'muted',
  draft: 'muted',
};

function Level({ label, value, decimals, tone }) {
  const formatted = formatSignalPrice(value, decimals);
  return (
    <div className={clsx('ticket__level', tone && `ticket__level--${tone}`, formatted === null && 'ticket__level--unset')}>
      <dt>{label}</dt>
      <dd>{formatted ?? resolveCopy('signals.notSet')}</dd>
    </div>
  );
}

/** A published signal drawn as a trade ticket. Expects the output of normalizeSignal(). */
function SignalTicket({ signal, compact = false, showWire = false, as: Tag = 'article' }) {
  if (!signal) return null;
  const statusTone = STATUS_TONE[signal.status] || 'muted';
  const showRemaining = signal.remainingPortion !== null && signal.remainingPortion < 100 && signal.isLive;
  const hasSide = signal.side !== 'neutral';

  return (
    <Tag className={clsx('ticket', `ticket--${signal.side}`, compact && 'ticket--compact', !signal.isLive && 'ticket--settled')}>
      <header className="ticket__head">
        <span className={clsx('ticket__instrument', !signal.instrument && 'ticket__instrument--placeholder')}>
          {signal.instrument || resolveCopy('signals.draftInstrument')}
        </span>
        <span className={clsx('pill', hasSide ? `pill--${signal.side}` : 'pill--muted')}>
          {hasSide ? signal.orderTypeLabel : resolveCopy('signals.draftOrderType')}
        </span>
      </header>

      <dl className="ticket__levels">
        <Level label={resolveCopy('signals.entry')} value={signal.entry} decimals={signal.decimals} />
        <Level
          label={resolveCopy('signals.level.stopLoss')}
          value={signal.stopLoss}
          decimals={signal.decimals}
          tone={hasSide ? 'sell' : null}
        />
        {(signal.takeProfits.some((tp) => tp !== null && tp !== undefined) ? signal.takeProfits : [null]).map((tp, index) => (
          <Level
            key={`tp-${index}`}
            label={resolveCopy('signals.level.target', { n: index + 1 })}
            value={tp}
            decimals={signal.decimals}
            tone={hasSide ? 'buy' : null}
          />
        ))}
      </dl>

      {showWire ? (
        <div className="ticket__wire">
          <span className="ticket__wire-label">{resolveCopy('signals.wireLabel')}</span>
          <p className="ticket__wire-text">{buildSignalWireText(signal)}</p>
        </div>
      ) : null}

      <div className="ticket__perforation" aria-hidden="true" />

      <footer className="ticket__foot">
        <span className={clsx('pill', 'pill--status', `pill--${statusTone}`)}>
          {signal.isLive ? <span className="pill__dot" aria-hidden="true" /> : null}
          {resolveCopy(`signals.status.${signal.status}`)}
        </span>
        {signal.publisher ? (
          <span className="ticket__publisher">{resolveCopy('signals.publishedBy', { name: signal.publisher })}</span>
        ) : null}
        <time className="ticket__time" dateTime={signal.publishedAt || undefined}>
          {formatBeirutDateTime(signal.publishedAt)}
        </time>
        {showRemaining ? (
          <span className="ticket__remaining">{resolveCopy('signals.remaining', { n: signal.remainingPortion })}</span>
        ) : null}
      </footer>
    </Tag>
  );
}

export default SignalTicket;
