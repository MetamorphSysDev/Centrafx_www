import { resolveCopy } from '@/utils/helpers/copy';

function formatPoints(value) {
  const n = Number(value) || 0;
  return n > 0 ? `+${n}` : String(n);
}

/** Round n of N with a dot per round, plus the running W/L/D and points. */
function RunProgress({ run, roundNumber = null }) {
  if (!run) return null;
  const total = Number(run.totalRounds) || 0;
  const done = Number(run.completedRounds) || 0;
  const current = roundNumber ?? Math.min(total, done + 1);

  return (
    <div className="run-progress">
      <div className="run-progress__head">
        <strong>{resolveCopy('games.sniper.round', { n: current, total })}</strong>
        <span className="tiny muted mono">
          {resolveCopy('games.sniper.record', {
            w: run.winsCount ?? 0,
            l: run.lossesCount ?? 0,
            d: run.drawsCount ?? 0,
            points: formatPoints(run.totalPoints),
          })}
        </span>
      </div>
      <ol className="run-progress__dots" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <li
            key={i}
            className={i < done ? 'is-done' : i + 1 === current ? 'is-current' : ''}
          />
        ))}
      </ol>
    </div>
  );
}

export default RunProgress;
