import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { GAME_TITLE_KEYS, ROUTES } from '@/app/constants/app-constants';
import EmptyState from '@/components/common/EmptyState';
import { fetchGamesHistory } from '@/store/features/games/gamesSlice';
import { resolveCopy } from '@/utils/helpers/copy';
import { formatDateTime } from '@/utils/helpers/date';

function formatDelta(delta) {
  const n = Number(delta);
  if (!Number.isFinite(n)) return '—';
  return n > 0 ? `+${n}` : String(n);
}

function GamesHistoryPage() {
  const dispatch = useDispatch();
  const history = useSelector((state) => state.games.history);

  useEffect(() => {
    dispatch(fetchGamesHistory({ page: 1, pageSize: 30 }));
  }, [dispatch]);

  return (
    <div className="page page--games">
      <div className="page-head">
        <div>
          <Link className="tiny" to={ROUTES.GAMES}>{resolveCopy('games.backToHub')}</Link>
          <h3>{resolveCopy('games.history.title')}</h3>
        </div>
      </div>

      <div className="panel">
        <div className="panel__body">
          {history.loading ? <p className="muted">{resolveCopy('common.loading')}</p> : null}
          {history.error ? <p className="form-error">{history.error}</p> : null}
          {!history.loading && !history.items.length ? (
            <EmptyState compact title="games.history.empty" />
          ) : (
            <ul className="games-history">
              {history.items.map((row) => (
                <li key={row.uuid || row.session_uuid || row.sessionUuid} className="games-history__row">
                  <div>
                    <strong>
                      {resolveCopy(GAME_TITLE_KEYS[row.game_key || row.gameKey] || 'games.title')}
                    </strong>
                    <span className="tiny muted">
                      {' '}
                      {resolveCopy(`games.difficulty.${row.difficulty}`)}
                    </span>
                    <span className="tiny muted">
                      {' '}
                      {row.outcome}
                      {row.is_timeout || row.isTimeout
                        ? ` · ${resolveCopy('games.history.timeout')}`
                        : ''}
                    </span>
                    <div className="tiny muted">
                      {formatDateTime(row.settled_at || row.settledAt)}
                    </div>
                  </div>
                  <strong className="mono">
                    {resolveCopy('games.history.points', {
                      delta: formatDelta(row.points_delta ?? row.pointsDelta),
                    })}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default GamesHistoryPage;
