import { resolveCopy } from '@/utils/helpers/copy';

function DifficultyPicker({ difficulties = [], value, onChange, disabled }) {
  return (
    <div className="difficulty-picker">
      <h4>{resolveCopy('games.pickDifficulty')}</h4>
      <div className="difficulty-picker__grid">
        {difficulties.map((row) => {
          const difficulty = row.difficulty;
          const selected = value === difficulty;
          return (
            <button
              key={difficulty}
              type="button"
              className={`difficulty-picker__btn${selected ? ' is-active' : ''}`}
              disabled={disabled}
              onClick={() => onChange(difficulty)}
            >
              <strong>{resolveCopy(`games.difficulty.${difficulty}`)}</strong>
              <span className="tiny muted">
                {resolveCopy('games.pointsHint', {
                  win: row.winPoints,
                  loss: row.lossPoints,
                  seconds: row.timeLimitSeconds,
                  candles: row.config?.visibleCandles ?? '—',
                })}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default DifficultyPicker;
