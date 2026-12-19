import { resolveCopy } from '@/utils/helpers/copy';

/** End-of-run totals shown inside the last round's result popup. */
function RunSummary({ run }) {
  if (!run || run.status !== 'completed') return null;
  const rounds = Number(run.totalRounds) || 0;
  const avg = rounds ? Math.round((Number(run.totalScore) || 0) / rounds) : 0;
  const points = Number(run.totalPoints) || 0;

  return (
    <div className="run-summary">
      <h4>{resolveCopy('games.sniper.runDone')}</h4>
      <dl className="run-summary__grid">
        <div>
          <dt>{resolveCopy('games.sniper.summary.record')}</dt>
          <dd className="mono">{`${run.winsCount} / ${run.lossesCount} / ${run.drawsCount}`}</dd>
        </div>
        <div>
          <dt>{resolveCopy('games.sniper.summary.points')}</dt>
          <dd className="mono">{points > 0 ? `+${points}` : points}</dd>
        </div>
        <div>
          <dt>{resolveCopy('games.sniper.summary.avgScore')}</dt>
          <dd className="mono">{avg}</dd>
        </div>
      </dl>
    </div>
  );
}

export default RunSummary;
