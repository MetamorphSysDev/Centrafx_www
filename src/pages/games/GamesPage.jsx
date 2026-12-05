import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchGames, submitCandlePrediction } from '@/store/features/games/gamesSlice';
import EmptyState from '@/components/common/EmptyState';
import { resolveCopy } from '@/utils/helpers/copy';

function GamesPage() {
  const dispatch = useDispatch();
  const games = useSelector((state) => state.games);
  const [direction, setDirection] = useState(null);

  const leaderboard = games.leaderboard || games.data?.leaderboard || [];
  const stats = games.stats || games.data?.stats || null;
  const candle = games.candle || games.data?.candle || null;

  useEffect(() => {
    dispatch(fetchGames({}));
  }, [dispatch]);

  const onPredict = (next) => {
    setDirection(next);
    dispatch(submitCandlePrediction({ timeframe: candle?.timeframe || '5m', direction: next }));
  };

  return (
    <div className="page page--games">
      <div className="page-head">
        <div>
          <h3>{resolveCopy('games.title')}</h3>
          <p>Predict the next candle. Climb the board.</p>
        </div>
        {stats ? (
          <div className="kpi-strip kpi-strip--compact">
            <div className="kpi">
              <span className="tiny muted">Streak</span>
              <strong className={Number(stats.streak) > 0 ? 'up' : ''}>{stats.streak ?? '—'}</strong>
            </div>
            <div className="kpi">
              <span className="tiny muted">Rank</span>
              <strong>{stats.rank != null ? `#${stats.rank}` : '—'}</strong>
            </div>
            <div className="kpi">
              <span className="tiny muted">Score</span>
              <strong>{stats.score ?? '—'}</strong>
            </div>
          </div>
        ) : null}
      </div>

      <div className="games-board">
        <div className="panel">
          <div className="panel__head">
            <h4>
              {candle?.pair || 'Candle game'}
              {candle?.timeframe ? ` · next ${candle.timeframe}` : ''}
            </h4>
            {candle?.closesIn ? <span className="mono tiny">Closes in {candle.closesIn}</span> : null}
          </div>
          <div className="panel__body">
            {candle?.candles?.length ? (
              <svg className="candle-chart" viewBox="0 0 320 140" role="img" aria-label="Candle strip">
                <g stroke="var(--cfx-border-soft)" strokeWidth="1">
                  <line x1="0" y1="35" x2="320" y2="35" />
                  <line x1="0" y1="70" x2="320" y2="70" />
                  <line x1="0" y1="105" x2="320" y2="105" />
                </g>
              </svg>
            ) : (
              <EmptyState compact title="common.noRecords" />
            )}

            <div className="predict-row">
              <button
                className={`predict predict--up${direction === 'above' ? ' is-active' : ''}`}
                type="button"
                onClick={() => onPredict('above')}
              >
                ▲ Above
              </button>
              <button
                className={`predict predict--down${direction === 'below' ? ' is-active' : ''}`}
                type="button"
                onClick={() => onPredict('below')}
              >
                ▼ Below
              </button>
            </div>

            {candle?.crowd ? (
              <div className="crowd">
                <span className="tiny muted">Crowd</span>
                <div className="crowd__bar">
                  <i style={{ width: `${candle.crowd.above ?? 50}%` }} />
                </div>
                <div className="crowd__meta">
                  <span className="up">{candle.crowd.above ?? 0}% Above</span>
                  <span className="down">{candle.crowd.below ?? 0}% Below</span>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="panel">
          <div className="panel__head">
            <h4>Leaderboard</h4>
            <span className="tiny muted">Today</span>
          </div>
          <div className="lb">
            {leaderboard.length ? (
              leaderboard.map((row, index) => (
                <div key={row.id || index} className={`lb__row${row.you ? ' is-you' : ''}`}>
                  <span className="lb__rank">{index + 1}</span>
                  <span className="lb__avatar">{row.initials || String(row.name || '?').slice(0, 2)}</span>
                  <div>
                    <strong>{row.name}</strong>
                    <div className="tiny muted">
                      {row.wins != null ? `${row.wins} wins` : row.subtitle || ''}
                    </div>
                  </div>
                  <strong className="mono">{row.score ?? '—'}</strong>
                </div>
              ))
            ) : (
              <EmptyState compact title="common.noRecords" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default GamesPage;
