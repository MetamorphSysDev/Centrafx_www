import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from '@/app/constants/app-constants';
import EmptyState from '@/components/common/EmptyState';
import { fetchGamesLeaderboard } from '@/store/features/games/gamesSlice';
import { resolveCopy } from '@/utils/helpers/copy';

function GamesLeaderboardPage() {
  const dispatch = useDispatch();
  const leaderboard = useSelector((state) => state.games.leaderboard);

  useEffect(() => {
    dispatch(fetchGamesLeaderboard({ page: 1, pageSize: 25 }));
  }, [dispatch]);

  return (
    <div className="page page--games">
      <div className="page-head">
        <div>
          <Link className="tiny" to={ROUTES.GAMES}>{resolveCopy('games.backToHub')}</Link>
          <h3>{resolveCopy('games.leaderboard.title')}</h3>
          {leaderboard.monthKey ? (
            <p className="tiny muted">
              {resolveCopy('games.leaderboard.month', { month: leaderboard.monthKey })}
            </p>
          ) : null}
        </div>
      </div>

      {leaderboard.currentUser ? (
        <div className="kpi-strip kpi-strip--compact">
          <div className="kpi">
            <span className="tiny muted">{resolveCopy('games.leaderboard.you')}</span>
            <strong>#{leaderboard.currentUser.rank}</strong>
          </div>
          <div className="kpi">
            <span className="tiny muted">{resolveCopy('games.monthlyBalance')}</span>
            <strong className="mono">{leaderboard.currentUser.balance}</strong>
          </div>
        </div>
      ) : null}

      <div className="panel">
        <div className="panel__body">
          {leaderboard.loading ? <p className="muted">{resolveCopy('common.loading')}</p> : null}
          {leaderboard.error ? <p className="form-error">{leaderboard.error}</p> : null}
          {!leaderboard.loading && !leaderboard.items.length ? (
            <EmptyState compact title="games.leaderboard.empty" />
          ) : (
            <div className="lb">
              {leaderboard.items.map((row) => (
                <div
                  key={row.userUuid || row.rank}
                  className={`lb__row${row.isCurrentUser ? ' is-you' : ''}`}
                >
                  <span className="lb__rank">{row.rank}</span>
                  <div>
                    <strong>{row.username}</strong>
                    {row.isCurrentUser ? (
                      <div className="tiny muted">{resolveCopy('games.leaderboard.you')}</div>
                    ) : null}
                  </div>
                  <strong className="mono">{row.balance}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default GamesLeaderboardPage;
