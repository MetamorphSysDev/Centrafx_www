import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  GAME_KEYS,
  GAMES_COMING_SOON,
  ROUTES,
} from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import Can from '@/components/guards/Can';
import EmptyState from '@/components/common/EmptyState';
import StreakBadge from '@/components/games/StreakBadge';
import { fetchGamesCatalog, fetchGamesStats } from '@/store/features/games/gamesSlice';
import { resolveCopy } from '@/utils/helpers/copy';

function GamesHubPage() {
  const dispatch = useDispatch();
  const catalog = useSelector((state) => state.games.catalog);
  const stats = useSelector((state) => state.games.stats);

  useEffect(() => {
    dispatch(fetchGamesCatalog());
    dispatch(fetchGamesStats({}));
  }, [dispatch]);

  const candleGame = useMemo(
    () => (catalog.games || []).find((g) => g.gameKey === GAME_KEYS.CANDLE_PREDICTION),
    [catalog.games]
  );

  const candleStats = useMemo(() => {
    const games = stats.data?.games || [];
    return games.find((g) => g.gameKey === GAME_KEYS.CANDLE_PREDICTION) || null;
  }, [stats.data]);

  const trapGame = useMemo(
    () => (catalog.games || []).find((g) => g.gameKey === GAME_KEYS.MARKET_TRAP),
    [catalog.games]
  );

  const trapStats = useMemo(() => {
    const games = stats.data?.games || [];
    return games.find((g) => g.gameKey === GAME_KEYS.MARKET_TRAP) || null;
  }, [stats.data]);

  const sniperGame = useMemo(
    () => (catalog.games || []).find((g) => g.gameKey === GAME_KEYS.CHART_SNIPER),
    [catalog.games]
  );

  const sniperStats = useMemo(() => {
    const games = stats.data?.games || [];
    return games.find((g) => g.gameKey === GAME_KEYS.CHART_SNIPER) || null;
  }, [stats.data]);

  const balance = catalog.monthlyBalance?.balance ?? stats.data?.monthlyBalance ?? 0;

  return (
    <div className="page page--games">
      <div className="page-head">
        <div>
          <h3>{resolveCopy('games.title')}</h3>
          <p>{resolveCopy('games.subtitle')}</p>
        </div>
        <div className="kpi-strip kpi-strip--compact">
          <div className="kpi">
            <span className="tiny muted">{resolveCopy('games.monthlyBalance')}</span>
            <strong className="mono">{balance}</strong>
          </div>
          <StreakBadge
            compact
            currentStreak={candleStats?.currentStreak ?? 0}
            bestStreak={candleStats?.bestStreak ?? 0}
          />
        </div>
      </div>

      <div className="games-hub-links">
        <Link to={ROUTES.GAMES_LEADERBOARD}>{resolveCopy('games.leaderboardLink')}</Link>
        <Link to={ROUTES.GAMES_HISTORY}>{resolveCopy('games.historyLink')}</Link>
        <Link to={ROUTES.GAMES_CANDLE_RULES}>{resolveCopy('games.rulesLink')}</Link>
        <Link to={ROUTES.GAMES_TRAP_RULES}>{resolveCopy('games.rulesLinkTrap')}</Link>
        <Link to={ROUTES.GAMES_SNIPER_RULES}>{resolveCopy('games.rulesLinkSniper')}</Link>
      </div>

      {catalog.loading && !candleGame ? (
        <p className="muted">{resolveCopy('common.loading')}</p>
      ) : null}
      {catalog.error ? <p className="form-error">{catalog.error}</p> : null}

      <div className="games-hub-grid">
        <article className="games-hub-card games-hub-card--playable">
          <div className="games-hub-card__head">
            <h4>{resolveCopy('games.titles.candlePrediction')}</h4>
            <p className="tiny muted">{resolveCopy('games.candle.blurb')}</p>
          </div>
          {candleGame?.difficulties?.length ? (
            <ul className="games-hub-card__diffs">
              {candleGame.difficulties.map((d) => (
                <li key={d.difficulty}>
                  <strong>{resolveCopy(`games.difficulty.${d.difficulty}`)}</strong>
                  <span className="tiny muted">
                    {resolveCopy('games.pointsHint', {
                      win: d.winPoints,
                      loss: d.lossPoints,
                      seconds: d.timeLimitSeconds,
                      candles: d.config?.visibleCandles ?? '—',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="common.noRecords" />
          )}
          <div className="games-hub-card__actions">
            <Can
              permission={DATA_PERMISSIONS.GAME_PLAY}
              fallback={<p className="tiny muted">{resolveCopy('games.needPlayPermission')}</p>}
            >
              <Link className="btn btn--primary" to={ROUTES.GAMES_CANDLE}>
                {candleGame?.hasOpenSession
                  ? resolveCopy('games.resume')
                  : resolveCopy('games.start')}
              </Link>
            </Can>
          </div>
        </article>

        <article className="games-hub-card games-hub-card--playable">
          <div className="games-hub-card__head">
            <h4>{resolveCopy('games.titles.marketTrap')}</h4>
            <p className="tiny muted">{resolveCopy('games.trap.blurb')}</p>
          </div>
          {trapGame?.difficulties?.length ? (
            <ul className="games-hub-card__diffs">
              {trapGame.difficulties.map((d) => (
                <li key={d.difficulty}>
                  <strong>{resolveCopy(`games.difficulty.${d.difficulty}`)}</strong>
                  <span className="tiny muted">
                    {resolveCopy('games.pointsHint', {
                      win: d.winPoints,
                      loss: d.lossPoints,
                      seconds: d.timeLimitSeconds,
                      candles: d.config?.visibleCandles ?? '—',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="common.noRecords" />
          )}
          <StreakBadge
            compact
            currentStreak={trapStats?.currentStreak ?? 0}
            bestStreak={trapStats?.bestStreak ?? 0}
          />
          <div className="games-hub-card__actions">
            <Can
              permission={DATA_PERMISSIONS.GAME_PLAY}
              fallback={<p className="tiny muted">{resolveCopy('games.needPlayPermission')}</p>}
            >
              <Link className="btn btn--primary" to={ROUTES.GAMES_TRAP}>
                {trapGame?.hasOpenSession
                  ? resolveCopy('games.resume')
                  : resolveCopy('games.start')}
              </Link>
            </Can>
          </div>
        </article>

        <article className="games-hub-card games-hub-card--playable">
          <div className="games-hub-card__head">
            <h4>{resolveCopy('games.titles.chartSniper')}</h4>
            <p className="tiny muted">{resolveCopy('games.sniper.blurb')}</p>
          </div>
          {sniperGame?.difficulties?.length ? (
            <ul className="games-hub-card__diffs">
              {sniperGame.difficulties.map((d) => (
                <li key={d.difficulty}>
                  <strong>{resolveCopy(`games.difficulty.${d.difficulty}`)}</strong>
                  <span className="tiny muted">
                    {resolveCopy('games.pointsHint', {
                      win: d.winPoints,
                      loss: d.lossPoints,
                      seconds: d.timeLimitSeconds,
                      candles: d.config?.visibleCandles ?? '—',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="common.noRecords" />
          )}
          <StreakBadge
            compact
            currentStreak={sniperStats?.currentStreak ?? 0}
            bestStreak={sniperStats?.bestStreak ?? 0}
          />
          <div className="games-hub-card__actions">
            <Can
              permission={DATA_PERMISSIONS.GAME_PLAY}
              fallback={<p className="tiny muted">{resolveCopy('games.needPlayPermission')}</p>}
            >
              <Link className="btn btn--primary" to={ROUTES.GAMES_SNIPER}>
                {sniperGame?.hasOpenSession
                  ? resolveCopy('games.resume')
                  : resolveCopy('games.start')}
              </Link>
            </Can>
          </div>
        </article>

        {GAMES_COMING_SOON.map((game) => (
          <article key={game.gameKey} className="games-hub-card games-hub-card--soon">
            <h4>{resolveCopy(game.titleKey)}</h4>
            <p className="tiny muted">{resolveCopy('games.comingSoon')}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export default GamesHubPage;
