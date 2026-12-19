import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  GAMES_EXPIRE_GRACE_RETRY_MS,
  GAME_KEYS,
  ROUTES,
} from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import Can from '@/components/guards/Can';
import CandleChart from '@/components/games/CandleChart';
import DifficultyPicker from '@/components/games/DifficultyPicker';
import OhlcReadout from '@/components/games/OhlcReadout';
import TrapButtons from '@/components/games/TrapButtons';
import ResultOverlay from '@/components/games/ResultOverlay';
import SessionCountdown from '@/components/games/SessionCountdown';
import StreakBadge from '@/components/games/StreakBadge';
import {
  clearActiveRound,
  closeResultOverlay,
  expireTrapSession,
  fetchGamesCatalog,
  fetchGamesStats,
  resumeTrapSession,
  setDifficultyDraft,
  startTrapSession,
  submitTrapSession,
} from '@/store/features/games/gamesSlice';
import { resolveCopy } from '@/utils/helpers/copy';
import { formatDateTime } from '@/utils/helpers/date';

function TrapRoundPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const catalog = useSelector((state) => state.games.catalog);
  const stats = useSelector((state) => state.games.stats);
  const sessionState = useSelector((state) => state.games.session);
  const [phase, setPhase] = useState('boot');
  const expireInFlight = useRef(false);

  const trapGame = useMemo(
    () => (catalog.games || []).find((g) => g.gameKey === GAME_KEYS.MARKET_TRAP),
    [catalog.games]
  );
  const trapStats = useMemo(() => {
    const games = stats.data?.games || [];
    return games.find((g) => g.gameKey === GAME_KEYS.MARKET_TRAP) || null;
  }, [stats.data]);

  const openSession = sessionState.session;
  const scenario = sessionState.scenario;
  const visibleCandles = scenario?.visibleCandles || [];
  const lastVisible = visibleCandles.length
    ? visibleCandles[visibleCandles.length - 1]
    : null;
  const precision = scenario?.instrument?.pricePrecision ?? 2;
  const levelPrice = scenario?.level?.price ?? null;

  const refreshStats = useCallback(() => {
    dispatch(fetchGamesStats({ gameKey: GAME_KEYS.MARKET_TRAP }));
  }, [dispatch]);

  const enterFromResume = useCallback(async () => {
    dispatch(clearActiveRound());
    const result = await dispatch(resumeTrapSession());
    if (resumeTrapSession.fulfilled.match(result)) {
      if (result.payload?.openSession) {
        setPhase('play');
        return;
      }
      setPhase('pick');
    } else {
      setPhase('pick');
    }
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchGamesCatalog());
    refreshStats();
    enterFromResume();
  }, [dispatch, enterFromResume, refreshStats]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (phase !== 'play' && !sessionState.overlayOpen) return;
      dispatch(resumeTrapSession()).then((action) => {
        if (resumeTrapSession.fulfilled.match(action)) {
          const open = action.payload?.openSession;
          if (open) {
            setPhase('play');
          } else if (action.payload?.lastExpiredResult?.result) {
            setPhase('pick');
            refreshStats();
          }
        }
      });
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onVisible);
    };
  }, [dispatch, phase, refreshStats, sessionState.overlayOpen]);

  const handleStart = async (difficulty) => {
    const diff = difficulty || sessionState.difficulty;
    if (!diff) return;
    dispatch(setDifficultyDraft(diff));
    const result = await dispatch(startTrapSession({ difficulty: diff }));
    if (startTrapSession.fulfilled.match(result)) {
      setPhase('play');
      refreshStats();
    }
  };

  const handleAnswer = async (answer) => {
    if (!openSession?.uuid || sessionState.submitting) return;
    const result = await dispatch(
      submitTrapSession({ sessionUuid: openSession.uuid, answer })
    );
    if (submitTrapSession.fulfilled.match(result)) {
      refreshStats();
    } else {
      const resumed = await dispatch(resumeTrapSession());
      if (resumeTrapSession.fulfilled.match(resumed)) {
        if (!resumed.payload?.openSession) setPhase('pick');
      }
    }
  };

  const handleReachZero = useCallback(async () => {
    if (!openSession?.uuid || expireInFlight.current || sessionState.overlayOpen) return;
    expireInFlight.current = true;
    try {
      const result = await dispatch(expireTrapSession({ sessionUuid: openSession.uuid }));
      if (expireTrapSession.fulfilled.match(result)) {
        refreshStats();
        return;
      }
      if (result.payload?.status === 409) {
        await new Promise((r) => setTimeout(r, GAMES_EXPIRE_GRACE_RETRY_MS));
        const resumed = await dispatch(resumeTrapSession());
        if (resumeTrapSession.fulfilled.match(resumed)) {
          if (resumed.payload?.openSession) setPhase('play');
          else {
            refreshStats();
            setPhase('pick');
          }
        }
      }
    } finally {
      expireInFlight.current = false;
    }
  }, [dispatch, openSession?.uuid, refreshStats, sessionState.overlayOpen]);

  const onPlayAgain = async () => {
    dispatch(closeResultOverlay());
    dispatch(clearActiveRound());
    const diff = sessionState.difficulty || trapGame?.difficulties?.[0]?.difficulty;
    if (diff) await handleStart(diff);
    else setPhase('pick');
  };

  const onChangeDifficulty = () => {
    dispatch(closeResultOverlay());
    dispatch(clearActiveRound());
    setPhase('pick');
  };

  const scenarioError =
    sessionState.errorCode === 'GAME_SCENARIO_UNAVAILABLE'
      ? resolveCopy('games.scenarioUnavailable')
      : sessionState.error;

  return (
    <div className="page page--games page--trap-round">
      <div className="page-head">
        <div>
          <Link className="tiny" to={ROUTES.GAMES}>{resolveCopy('games.backToHub')}</Link>
          <h3>{resolveCopy('games.titles.marketTrap')}</h3>
        </div>
        <StreakBadge
          compact
          currentStreak={
            sessionState.lastResult?.playerStats?.currentStreak
            ?? trapStats?.currentStreak
            ?? 0
          }
          bestStreak={
            sessionState.lastResult?.playerStats?.bestStreak
            ?? trapStats?.bestStreak
            ?? 0
          }
        />
      </div>

      {phase === 'boot' || sessionState.loading ? (
        <p className="muted">{resolveCopy('common.loading')}</p>
      ) : null}

      {phase === 'pick' && !sessionState.overlayOpen ? (
        <div className="panel">
          <div className="panel__body">
            {scenarioError ? <p className="form-error">{scenarioError}</p> : null}
            <DifficultyPicker
              difficulties={trapGame?.difficulties || []}
              value={sessionState.difficulty}
              onChange={(d) => dispatch(setDifficultyDraft(d))}
              disabled={sessionState.loading}
            />
            <Can
              permission={DATA_PERMISSIONS.GAME_PLAY}
              fallback={<p className="tiny muted">{resolveCopy('games.needPlayPermission')}</p>}
            >
              <button
                type="button"
                className="btn btn--primary"
                disabled={!sessionState.difficulty || sessionState.loading}
                onClick={() => handleStart(sessionState.difficulty)}
              >
                {resolveCopy('games.start')}
              </button>
            </Can>
          </div>
        </div>
      ) : null}

      {phase === 'play' && openSession && scenario ? (
        <div className="panel">
          <div className="panel__head">
            <h4>
              {scenario.instrument?.code || resolveCopy('games.candle.instrument')}
              {scenario.timeframe ? ` · ${scenario.timeframe}` : ''}
            </h4>
            <SessionCountdown
              key={`${openSession.uuid}-${openSession.serverNow}-${openSession.remainingMs}`}
              remainingMs={openSession.remainingMs}
              onReachZero={handleReachZero}
            />
          </div>
          <div className="panel__body">
            {lastVisible?.openAt ? (
              <p className="tiny muted">{formatDateTime(lastVisible.openAt)}</p>
            ) : null}
            <CandleChart
              candles={visibleCandles}
              showNextSlot
              levelPrice={levelPrice}
            />
            {scenario.level ? (
              <p className="tiny muted">
                {resolveCopy('games.trap.level')}
                {': '}
                {scenario.level.type}
                {' '}
                {Number(scenario.level.price).toFixed(precision)}
              </p>
            ) : null}
            {scenario.higherTimeframeCandles?.length ? (
              <>
                <p className="tiny muted">
                  {resolveCopy('games.trap.higherTf')}
                  {scenario.higherTimeframe ? ` · ${scenario.higherTimeframe}` : ''}
                </p>
                <CandleChart
                  candles={scenario.higherTimeframeCandles}
                  showNextSlot={false}
                  levelPrice={levelPrice}
                />
              </>
            ) : null}
            <OhlcReadout candle={lastVisible} precision={precision} />
            <Can
              permission={DATA_PERMISSIONS.GAME_PLAY}
              fallback={<p className="tiny muted">{resolveCopy('games.needPlayPermission')}</p>}
            >
              <TrapButtons
                disabled={sessionState.submitting || sessionState.overlayOpen}
                onAnswer={handleAnswer}
              />
            </Can>
            {sessionState.error && sessionState.errorCode !== 'GAME_SCENARIO_UNAVAILABLE' ? (
              <p className="form-error">{sessionState.error}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {sessionState.overlayOpen && sessionState.lastResult ? (
        <ResultOverlay
          settle={sessionState.lastResult}
          visibleCandles={visibleCandles}
          levelPrice={levelPrice}
          onPlayAgain={onPlayAgain}
          onChangeDifficulty={onChangeDifficulty}
          onClose={() => {
            dispatch(closeResultOverlay());
            dispatch(clearActiveRound());
            setPhase('pick');
            navigate(ROUTES.GAMES_TRAP);
          }}
        />
      ) : null}
    </div>
  );
}

export default TrapRoundPage;
