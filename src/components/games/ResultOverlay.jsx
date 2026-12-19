import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';
import CandleChart from '@/components/games/CandleChart';

function formatDelta(delta) {
  const n = Number(delta);
  if (!Number.isFinite(n)) return '—';
  if (n > 0) return `+${n}`;
  return String(n);
}

/**
 * Optional slots (Chart Sniper): `headlineKey` overrides the headline, `chartProps` and
 * `chartOverlay(scale)` extend the reveal chart, `details` renders below it, and
 * `playAgainLabelKey` renames the primary action. Change difficulty hides without a handler.
 */
function ResultOverlay({
  settle,
  visibleCandles = [],
  levelPrice = null,
  onPlayAgain,
  onChangeDifficulty,
  onClose,
  headlineKey: headlineOverride = null,
  chartProps = null,
  chartOverlay = null,
  details = null,
  playAgainLabelKey = 'games.playAgain',
}) {
  if (!settle?.result) return null;
  const result = settle.result;
  const reveal = result.reveal?.hiddenCandle || result.reveal?.hidden_candle || null;
  const replayCandles = result.reveal?.lookaheadCandles || result.reveal?.lookahead_candles || [];
  const explanation = result.reveal?.explanation || null;
  const revealLevel = levelPrice ?? result.reveal?.level?.price ?? null;
  const outcome = result.outcome;
  const isTimeout = result.isTimeout === true;
  const reason = result.breakdown?.reason;
  const floorApplied = result.breakdown?.floorApplied === true;
  const streak = settle.playerStats?.currentStreak ?? 0;

  let headlineKey = 'games.outcome.loss';
  if (isTimeout || reason === 'timeout') headlineKey = 'games.outcome.timeout';
  else if (outcome === 'win') headlineKey = 'games.outcome.win';
  else if (outcome === 'draw' || reason === 'doji') headlineKey = 'games.outcome.doji';
  if (headlineOverride) headlineKey = headlineOverride;

  return (
    <div className="result-overlay" role="dialog" aria-modal="true">
      <div className="result-overlay__card">
        <button type="button" className="result-overlay__close" onClick={onClose}>
          {resolveCopy('common.close')}
        </button>
        <h3>{resolveCopy(headlineKey)}</h3>
        <p className="mono">
          {resolveCopy('games.outcome.points', { delta: formatDelta(result.pointsDelta) })}
        </p>
        <p className="tiny muted">
          {resolveCopy('games.outcome.streakNow', { streak })}
        </p>
        {floorApplied ? (
          <p className="tiny muted">{resolveCopy('games.outcome.floor')}</p>
        ) : null}
        <CandleChart
          candles={visibleCandles}
          revealCandle={reveal}
          revealCandles={replayCandles}
          levelPrice={revealLevel}
          showNextSlot={false}
          {...(chartProps || {})}
        >
          {chartOverlay}
        </CandleChart>
        {explanation ? <p className="tiny">{explanation}</p> : null}
        {details}
        <div className="result-overlay__actions">
          <button type="button" className="btn btn--primary" onClick={onPlayAgain}>
            {resolveCopy(playAgainLabelKey)}
          </button>
          {onChangeDifficulty ? (
            <button type="button" className="btn" onClick={onChangeDifficulty}>
              {resolveCopy('games.changeDifficulty')}
            </button>
          ) : null}
          <Link className="btn btn--ghost" to={ROUTES.GAMES} onClick={onClose}>
            {resolveCopy('games.backToHub')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ResultOverlay;
