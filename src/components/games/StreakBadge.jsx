import { resolveCopy } from '@/utils/helpers/copy';

function StreakBadge({ currentStreak = 0, bestStreak = 0, compact = false }) {
  return (
    <div className={`streak-badge${compact ? ' streak-badge--compact' : ''}`}>
      <div className="kpi">
        <span className="tiny muted">{resolveCopy('games.streak')}</span>
        <strong className={Number(currentStreak) > 0 ? 'up' : ''}>{currentStreak ?? 0}</strong>
      </div>
      <div className="kpi">
        <span className="tiny muted">{resolveCopy('games.bestStreak')}</span>
        <strong>{bestStreak ?? 0}</strong>
      </div>
    </div>
  );
}

export default StreakBadge;
