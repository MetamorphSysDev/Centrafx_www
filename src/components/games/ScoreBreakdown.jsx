import { resolveCopy } from '@/utils/helpers/copy';
import { formatPrice } from '@/utils/helpers/tradeMath';

const PARTS = [
  { key: 'entry', labelKey: 'games.sniper.part.entry' },
  { key: 'outcome', labelKey: 'games.sniper.part.outcome' },
  { key: 'risk', labelKey: 'games.sniper.part.risk' },
];

function pct(weight) {
  const n = Number(weight);
  return Number.isFinite(n) ? `${Math.round(n * 100)}%` : '';
}

/** Three-part score (entry, outcome, risk) plus how the trade filled and exited. */
function ScoreBreakdown({ result, precision, bestSide = null }) {
  const breakdown = result?.breakdown || {};
  const parts = breakdown.parts;
  const weights = breakdown.weights || {};
  const trade = breakdown.trade;
  if (!parts || !trade) return null;

  return (
    <div className="score-breakdown">
      <ul className="score-breakdown__parts">
        {PARTS.map(({ key, labelKey }) => (
          <li key={key}>
            <span>
              {resolveCopy(labelKey)}
              <span className="tiny muted">{` · ${pct(weights[key])}`}</span>
            </span>
            <span className="score-breakdown__bar" aria-hidden="true">
              <span style={{ width: `${Math.max(0, Math.min(100, Number(parts[key]) || 0))}%` }} />
            </span>
            <strong className="mono">{Math.round(Number(parts[key]) || 0)}</strong>
          </li>
        ))}
        <li className="score-breakdown__total">
          <span>{resolveCopy('games.sniper.total')}</span>
          <span />
          <strong className="mono">{Math.round(Number(result.score) || 0)}</strong>
        </li>
      </ul>

      <dl className="score-breakdown__trade">
        <div>
          <dt>{resolveCopy('games.sniper.exit')}</dt>
          <dd>{resolveCopy(`games.sniper.exitReason.${trade.exitReason}`)}</dd>
        </div>
        <div>
          <dt>{resolveCopy('games.sniper.orderType')}</dt>
          <dd>{resolveCopy(`games.sniper.order.${trade.orderType}`)}</dd>
        </div>
        {trade.fillPrice != null ? (
          <div>
            <dt>{resolveCopy('games.sniper.fill')}</dt>
            <dd className="mono">{formatPrice(trade.fillPrice, precision)}</dd>
          </div>
        ) : null}
        {trade.exitPrice != null ? (
          <div>
            <dt>{resolveCopy('games.sniper.exitPrice')}</dt>
            <dd className="mono">{formatPrice(trade.exitPrice, precision)}</dd>
          </div>
        ) : null}
        <div>
          <dt>{resolveCopy('games.sniper.rMultiple')}</dt>
          <dd className="mono">{trade.r == null ? '—' : `${trade.r}R`}</dd>
        </div>
        <div>
          <dt>{resolveCopy('games.sniper.rr')}</dt>
          <dd className="mono">{trade.rr == null ? '—' : `1:${trade.rr}`}</dd>
        </div>
      </dl>
      {bestSide ? (
        <p className="tiny muted">
          {resolveCopy('games.sniper.bestSide', { side: resolveCopy(`games.sniper.${bestSide}`) })}
        </p>
      ) : null}
    </div>
  );
}

export default ScoreBreakdown;
