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
import PredictButtons from '@/components/games/PredictButtons';
import ResultOverlay from '@/components/games/ResultOverlay';
import SessionCountdown from '@/components/games/SessionCountdown';
import StreakBadge from '@/components/games/StreakBadge';
import {
  clearActiveRound,
  closeResultOverlay,
  expireCandleSession,
  fetchGamesCatalog,
  fetchGamesStats,
  resumeCandleSession,
  setDifficultyDraft,
  startCandleSession,
  submitCandleSession,
} from '@/store/features/games/gamesSlice';
import { resolveCopy } from '@/utils/helpers/copy';
import { formatDateTime } from '@/utils/helpers/date';

function CandleRoundPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const catalog = useSelector((state) => state.games.catalog);
  const stats = useSelector((state) => state.games.stats);
  const sessionState = useSelector((state) => state.games.session);
  const [phase, setPhase] = useState('boot'); // boot | pick | play
  const expireInFlight = useRef(false);
  const lastRemainingAnchor = useRef(null);

  const candleGame = useMemo(
    () => (catalog.games || []).find((g) => g.gameKey === GAME_KEYS.CANDLE_PREDICTION),
    [catalog.games]
  );
  const candleStats = useMemo(() => {
    const games = stats.data?.games || [];
    return games.find((g) => g.gameKey === GAME_KEYS.CANDLE_PREDICTION) || null;
  }, [stats.data]);

  const openSession = sessionState.session;
  const scenario = sessionState.scenario;
  const rules = sessionState.rules;
  const visibleCandles = scenario?.visibleCandles || [];
  const lastVisible = visibleCandles.length
    ? visibleCandles[visibleCandles.length - 1]
    : null;
  const precision = scenario?.instrument?.pricePrecision ?? 2;

  const refreshStats = useCallback(() => {
    dispatch(fetchGamesStats({ gameKey: GAME_KEYS.CANDLE_PREDICTION }));
  }, [dispatch]);

  const enterFromResume = useCallback(async () => {
    const result = await dispatch(resumeCandleSession());
    if (resumeCandleSession.fulfilled.match(result)) {
      const payload = result.payload;
      if (payload?.openSession) {
        lastRemainingAnchor.current = payload.openSession.remainingMs;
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

  // Visibility / phone sleep: resume and trust server remainingMs.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (phase !== 'play' && !sessionState.overlayOpen) return;
      dispatch(resumeCandleSession()).then((action) => {
        if (resumeCandleSession.fulfilled.match(action)) {
          const open = action.payload?.openSession;
          if (open) {
            lastRemainingAnchor.current = open.remainingMs;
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
    const result = await dispatch(startCandleSession({ difficulty: diff }));
    if (startCandleSession.fulfilled.match(result)) {
      lastRemainingAnchor.current = result.payload?.session?.remainingMs ?? null;
      setPhase('play');
      refreshStats();
    }
  };

  const handlePredict = async (direction) => {
    if (!openSession?.uuid || sessionState.submitting) return;
    const result = await dispatch(
      submitCandleSession({ sessionUuid: openSession.uuid, direction })
    );
    if (submitCandleSession.fulfilled.match(result)) {
      refreshStats();
    } else {
      // Confirm whether session still open.
      const resumed = await dispatch(resumeCandleSession());
      if (resumeCandleSession.fulfilled.match(resumed)) {
        if (resumed.payload?.openSession) {
          lastRemainingAnchor.current = resumed.payload.openSession.remainingMs;
        } else {
          // Round is gone on the server: leave the play screen so the page is never blank.
          setPhase('pick');
        }
      }
    }
  };

  const handleReachZero = useCallback(async () => {
    if (!openSession?.uuid || expireInFlight.current || sessionState.overlayOpen) return;
    expireInFlight.current = true;
    try {
      const result = await dispatch(expireCandleSession({ sessionUuid: openSession.uuid }));
      if (expireCandleSession.fulfilled.match(result)) {
        refreshStats();
        return;
      }
      // 409 = still in server grace — wait ~1.2s then resume. Never show an error.
      if (result.payload?.status === 409) {
        await new Promise((r) => setTimeout(r, GAMES_EXPIRE_GRACE_RETRY_MS));
        const resumed = await dispatch(resumeCandleSession());
        if (resumeCandleSession.fulfilled.match(resumed)) {
          if (resumed.payload?.openSession) {
            lastRemainingAnchor.current = resumed.payload.openSession.remainingMs;
            setPhase('play');
          } else {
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
    const diff = sessionState.difficulty || candleGame?.difficulties?.[0]?.difficulty;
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
    <div className="page page--games page--candle-round">
      <div className="page-head">
        <div>
          <Link className="tiny" to={ROUTES.GAMES}>{resolveCopy('games.backToHub')}</Link>
          <h3>{resolveCopy('games.titles.candlePrediction')}</h3>
        </div>
        <StreakBadge
          compact
          currentStreak={
            sessionState.lastResult?.playerStats?.currentStreak
            ?? candleStats?.currentStreak
            ?? 0
          }
          bestStreak={
            sessionState.lastResult?.playerStats?.bestStreak
            ?? candleStats?.bestStreak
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
              difficulties={candleGame?.difficulties || []}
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
            <CandleChart candles={visibleCandles} showNextSlot />
            {lastVisible?.openAt ? (
              <p className="tiny muted">{formatDateTime(lastVisible.openAt)}</p>
            ) : null}
            <OhlcReadout candle={lastVisible} precision={precision} />
            <Can
              permission={DATA_PERMISSIONS.GAME_PLAY}
              fallback={<p className="tiny muted">{resolveCopy('games.needPlayPermission')}</p>}
            >
              <PredictButtons
                disabled={sessionState.submitting || sessionState.overlayOpen}
                onPredict={handlePredict}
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
          onPlayAgain={onPlayAgain}
          onChangeDifficulty={onChangeDifficulty}
          onClose={() => {
            dispatch(closeResultOverlay());
            dispatch(clearActiveRound());
            setPhase('pick');
            navigate(ROUTES.GAMES_CANDLE);
          }}
        />
      ) : null}
    </div>
  );
}

export default CandleRoundPage;