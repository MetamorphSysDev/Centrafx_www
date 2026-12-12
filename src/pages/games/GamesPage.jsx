import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import { fetchGames, submitCandlePrediction } from '@/store/features/games/gamesSlice';
import EmptyState from '@/components/common/EmptyState';
import { resolveCopy } from '@/utils/helpers/copy';

const DIRECTIONS = ['above', 'below'];

function Scoreline({ stats }) {
  if (!stats) return null;
  const cells = [
    { key: 'streak', value: stats.streak ?? 0, up: Number(stats.streak) > 0 },
    { key: 'rank', value: stats.rank != null ? `#${stats.rank}` : resolveCopy('games.notRanked') },
    { key: 'score', value: stats.score ?? 0 },
  ];
  return (
    <dl className="scoreline">
      {cells.map((cell) => (
        <div key={cell.key} className="scoreline__cell">
          <dt>{resolveCopy(`games.${cell.key}`)}</dt>
          <dd className={clsx(cell.up && 'up')}>{cell.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function CandleRound({ candle, direction, onPredict }) {
  const title = candle?.timeframe
    ? resolveCopy('games.next', { timeframe: candle.timeframe })
    : resolveCopy('games.candleTitle');

  return (
    <section className="plane games-board__column games-round">
      <header className="column-head">
        <h2>{candle?.pair ? `${candle.pair} · ${title}` : title}</h2>
        {candle?.closesIn ? (
          <span className="mono">{resolveCopy('games.closesIn', { time: candle.closesIn })}</span>
        ) : null}
      </header>

      {candle ? (
        <>
          <div className="predict-row">
            {DIRECTIONS.map((next) => (
              <button
                key={next}
                type="button"
                className={clsx('predict', `predict--${next === 'above' ? 'up' : 'down'}`, direction === next && 'is-active')}
                aria-pressed={direction === next}
                onClick={() => onPredict(next)}
              >
                <span aria-hidden="true">{next === 'above' ? '▲' : '▼'}</span>
                {resolveCopy(`games.direction.${next}`)}
              </button>
            ))}
          </div>

          {candle.crowd ? (
            <div className="crowd">
              <span className="kicker">{resolveCopy('games.crowd')}</span>
              <progress
                className="crowd__bar"
                max={100}
                value={candle.crowd.above ?? 50}
                aria-label={resolveCopy('games.crowdShare', {
                  n: candle.crowd.above ?? 0,
                  direction: resolveCopy('games.direction.above'),
                })}
              />
              <div className="crowd__meta">
                {DIRECTIONS.map((side) => (
                  <span key={side} className={side === 'above' ? 'up' : 'down'}>
                    {resolveCopy('games.crowdShare', {
                      n: candle.crowd[side] ?? 0,
                      direction: resolveCopy(`games.direction.${side}`),
                    })}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState compact title="games.noRound" description="games.noRoundBody" />
      )}
    </section>
  );
}

function Leaderboard({ rows }) {
  return (
    <section className="plane games-board__column">
      <header className="column-head">
        <h2>{resolveCopy('games.leaderboard')}</h2>
        <span className="mono">{resolveCopy('games.today')}</span>
      </header>
      {rows.length ? (
        <ol className="lb">
          {rows.map((row, index) => (
            <li key={row.id || index} className={clsx('lb__row', row.you && 'is-you')}>
              <span className="lb__rank">{index + 1}</span>
              <span className="lb__avatar">{row.initials || String(row.name || '?').slice(0, 2)}</span>
              <div>
                <strong>{row.name}</strong>
                <div className="tiny muted">
                  {row.wins != null ? resolveCopy('games.wins', { n: Number(row.wins) }) : row.subtitle || ''}
                </div>
              </div>
              <strong className="mono">{row.score ?? 0}</strong>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState compact title="games.noScores" description="games.noScoresBody" />
      )}
    </section>
  );
}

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
      <header className="page-masthead">
        <h1 className="display display--page">{resolveCopy('games.title')}</h1>
        <p className="page-masthead__dek">{resolveCopy('games.dek')}</p>
        <Scoreline stats={stats} />
      </header>

      <div className="games-board">
        <CandleRound candle={candle} direction={direction} onPredict={onPredict} />
        <Leaderboard rows={leaderboard} />
      </div>

      <section className="plane games-how" aria-labelledby="games-how-title">
        <h2 id="games-how-title" className="games-how__title">{resolveCopy('games.how')}</h2>
        <ol className="games-how__steps">
          {[1, 2, 3].map((n) => (
            <li key={n}>
              <span className="games-how__num" aria-hidden="true">{n}</span>
              <span>{resolveCopy(`games.how.${n}`)}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default GamesPage;
