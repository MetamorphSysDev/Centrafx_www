import clsx from 'clsx';

/** Direction with shape + colour (never colour alone): ▲ buy, ▼ sell. */
function SidePill({ signal, suffix }) {
  if (!signal || signal.side === 'neutral') return null;
  return (
    <span className={clsx('side-pill', `side-pill--${signal.side}`)}>
      <span aria-hidden="true">{signal.side === 'buy' ? '▲' : '▼'}</span>
      {signal.orderTypeLabel}
      {suffix ? <span className="side-pill__suffix"> · {suffix}</span> : null}
    </span>
  );
}

export default SidePill;
