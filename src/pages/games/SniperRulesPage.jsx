import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { GAME_KEYS, ROUTES } from '@/app/constants/app-constants';
import { fetchGamesCatalog } from '@/store/features/games/gamesSlice';
import { resolveCopy } from '@/utils/helpers/copy';

function SniperRulesPage() {
  const dispatch = useDispatch();
  const catalog = useSelector((state) => state.games.catalog);

  useEffect(() => {
    dispatch(fetchGamesCatalog());
  }, [dispatch]);

  const sniperGame = useMemo(
    () => (catalog.games || []).find((g) => g.gameKey === GAME_KEYS.CHART_SNIPER),
    [catalog.games]
  );

  return (
    <div className="page page--games">
      <div className="page-head">
        <div>
          <Link className="tiny" to={ROUTES.GAMES}>{resolveCopy('games.backToHub')}</Link>
          <h3>{resolveCopy('games.sniper.rulesTitle')}</h3>
        </div>
      </div>

      <div className="panel">
        <div className="panel__body games-rules">
          <p>{resolveCopy('games.sniper.rulesIntro')}</p>
          <p><strong>{resolveCopy('games.rules.virtualOnly')}</strong></p>
          <p>{resolveCopy('games.sniper.rulesSetup')}</p>
          <p>{resolveCopy('games.sniper.rulesFill')}</p>
          <p>{resolveCopy('games.sniper.rulesScore')}</p>
          <p>{resolveCopy('games.sniper.rulesOutcome')}</p>
          <p>{resolveCopy('games.sniper.rulesRun')}</p>
          <p>{resolveCopy('games.rules.serverPicks')}</p>
          <p>{resolveCopy('games.rules.timeout')}</p>
          <p>{resolveCopy('games.rules.floor')}</p>

          {sniperGame?.difficulties?.length ? (
            <ul className="games-rules__diffs">
              {sniperGame.difficulties.map((d) => (
                <li key={d.difficulty}>
                  <strong>{resolveCopy(`games.difficulty.${d.difficulty}`)}</strong>
                  {' — '}
                  {resolveCopy('games.pointsHint', {
                    win: d.winPoints,
                    loss: d.lossPoints,
                    seconds: d.timeLimitSeconds,
                    candles: d.config?.visibleCandles ?? '—',
                  })}
                </li>
              ))}
            </ul>
          ) : null}

          <Link className="btn btn--primary" to={ROUTES.GAMES_SNIPER}>
            {resolveCopy('games.start')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default SniperRulesPage;
