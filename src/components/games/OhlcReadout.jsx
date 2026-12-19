import { resolveCopy } from '@/utils/helpers/copy';

function formatPrice(value, precision = 2) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(precision);
}

function OhlcReadout({ candle, precision = 2 }) {
  if (!candle) return null;
  const digits = Number.isFinite(Number(precision)) ? Number(precision) : 2;
  return (
    <dl className="ohlc-readout">
      <div>
        <dt>{resolveCopy('games.candle.open')}</dt>
        <dd className="mono">{formatPrice(candle.open, digits)}</dd>
      </div>
      <div>
        <dt>{resolveCopy('games.candle.high')}</dt>
        <dd className="mono">{formatPrice(candle.high, digits)}</dd>
      </div>
      <div>
        <dt>{resolveCopy('games.candle.low')}</dt>
        <dd className="mono">{formatPrice(candle.low, digits)}</dd>
      </div>
      <div>
        <dt>{resolveCopy('games.candle.close')}</dt>
        <dd className="mono">{formatPrice(candle.close, digits)}</dd>
      </div>
    </dl>
  );
}

export default OhlcReadout;
