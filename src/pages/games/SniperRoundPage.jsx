import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  GAMES_EXPIRE_GRACE_RETRY_MS,
  GAME_KEYS,
  ROUTES,
  SNIPER_DRAFT_PREFIX,
  SNIPER_SEEN_PREFIX,
} from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import Can from '@/components/guards/Can';
import CandleChart from '@/components/games/CandleChart';
import DifficultyPicker from '@/components/games/DifficultyPicker';
import ResultOverlay from '@/components/games/ResultOverlay';
import RunProgress from '@/components/games/RunProgress';
import RunSummary from '@/components/games/RunSummary';
import ScoreBreakdown from '@/components/games/ScoreBreakdown';
import SessionCountdown from '@/components/games/SessionCountdown';
import StreakBadge from '@/components/games/StreakBadge';
import TradeLinesLayer from '@/components/games/TradeLinesLayer';
import TradeSetupPanel from '@/components/games/TradeSetupPanel';
import {
  abandonSniperRun,
  clearActiveRound,
  closeResultOverlay,
  expireSniperSession,
  fetchGamesCatalog,
  fetchGamesStats,
  resumeSniperSession,
  setDifficultyDraft,
  showLastRoundResult,
  startSniperSession,
  submitSniperSession,
} from '@/store/features/games/gamesSlice';
import { resolveCopy } from '@/utils/helpers/copy';
import {
  defaultLevels,
  formatPrice,
  parseLevels,
  tradeMetrics,
  validateTrade,
} from '@/utils/helpers/tradeMath';

const CHART_HEIGHT = 240;
const EMPTY_DRAFT = { side: null, entry: '', stopLoss: '', takeProfit: '' };

function readStore(key) {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (_err) {
    return null;
  }
}

function writeStore(key, value) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch (_err) {
    // storage full or disabled: drafts are a convenience only
  }
}

function pruneDrafts(keepUuid) {
  try {
    const keys = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith(SNIPER_DRAFT_PREFIX) && key !== `${SNIPER_DRAFT_PREFIX}${keepUuid}`) keys.push(key);
    }
    keys.forEach((key) => window.sessionStorage.removeItem(key));
  } catch (_err) {
    // ignore
  }
}

function candleExtremes(candles) {
  if (!candles.length) return [];
  return [
    Math.max(...candles.map((c) => Number(c.high))),
    Math.min(...candles.map((c) => Number(c.low))),
  ];
}

function finiteLevels(levels) {
  return [levels?.entry, levels?.stopLoss, levels?.takeProfit].filter(Number.isFinite);
}

function SniperRoundPage() {
  const dispatch = useDispatch();
  const catalog = useSelector((state) => state.games.catalog);
  const stats = useSelector((state) => state.games.stats);
  const sessionState = useSelector((state) => state.games.session);
  const [phase, setPhase] = useState('boot');
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [animCount, setAnimCount] = useState(null);
  const [dragScale, setDragScale] = useState(null);
  const expireInFlight = useRef(false);
  const animateUuid = useRef(null);

  const sniperGame = useMemo(
    () => (catalog.games || []).find((g) => g.gameKey === GAME_KEYS.CHART_SNIPER),
    [catalog.games]
  );
  const sniperStats = useMemo(() => {
    const games = stats.data?.games || [];
    return games.find((g) => g.gameKey === GAME_KEYS.CHART_SNIPER) || null;
  }, [stats.data]);

  const openSession = sessionState.session?.status === 'open' ? sessionState.session : null;
  const scenario = sessionState.scenario;
  const run = sessionState.run;
  const runInProgress = run?.status === 'in_progress';
  const visibleCandles = useMemo(() => scenario?.visibleCandles || [], [scenario]);
  const precision = scenario?.instrument?.pricePrecision ?? 2;
  const pipSize = scenario?.instrument?.pipSize;
  const currentPrice = Number(scenario?.currentPrice);
  const limits = scenario?.limits || null;
  const animationMs = Number(sessionState.rules?.config?.animationMs) || 2000;
  const sessionUuid = openSession?.uuid || null;

  const refreshStats = useCallback(() => {
    dispatch(fetchGamesStats({ gameKey: GAME_KEYS.CHART_SNIPER }));
  }, [dispatch]);

  const enterFromResume = useCallback(async () => {
    dispatch(clearActiveRound());
    const result = await dispatch(resumeSniperSession());
    if (!resumeSniperSession.fulfilled.match(result)) {
      setPhase('pick');
      return;
    }
    const payload = result.payload || {};
    if (payload.openSession) {
      setPhase('play');
      return;
    }
    const lastUuid = payload.lastRound?.result?.uuid;
    if (!payload.lastExpiredResult && lastUuid && !readStore(`${SNIPER_SEEN_PREFIX}${lastUuid}`)) {
      dispatch(showLastRoundResult());
    }
    setPhase('pick');
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchGamesCatalog());
    refreshStats();
    enterFromResume();
  }, [dispatch, enterFromResume, refreshStats]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (phase !== 'play') return;
      dispatch(resumeSniperSession()).then((action) => {
        if (!resumeSniperSession.fulfilled.match(action)) return;
        if (action.payload?.openSession) setPhase('play');
        else {
          setPhase('pick');
          refreshStats();
        }
      });
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onVisible);
    };
  }, [dispatch, phase, refreshStats]);

  // Restore the line draft for this round (reload / come back before the deadline).
  useEffect(() => {
    if (!sessionUuid) return;
    setDraft(readStore(`${SNIPER_DRAFT_PREFIX}${sessionUuid}`) || EMPTY_DRAFT);
  }, [sessionUuid]);

  useEffect(() => {
    if (!sessionUuid || !draft.side) return;
    writeStore(`${SNIPER_DRAFT_PREFIX}${sessionUuid}`, draft);
  }, [sessionUuid, draft]);

  const shownResultUuid = sessionState.overlayOpen ? sessionState.lastResult?.result?.uuid : null;
  useEffect(() => {
    if (shownResultUuid) writeStore(`${SNIPER_SEEN_PREFIX}${shownResultUuid}`, true);
  }, [shownResultUuid]);

  // "Moving chart": fresh rounds slide the visible candles in over animationMs.
  useEffect(() => {
    if (!sessionUuid || animateUuid.current !== sessionUuid || !visibleCandles.length) return undefined;
    animateUuid.current = null;
    const total = visibleCandles.length;
    const from = Math.floor(total * 0.6);
    const started = performance.now();
    let frame = 0;
    const step = () => {
      const t = Math.min(1, (performance.now() - started) / animationMs);
      const count = from + Math.round((total - from) * t);
      setAnimCount(count >= total ? null : count);
      if (t < 1) frame = window.requestAnimationFrame(step);
    };
    setAnimCount(from);
    frame = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frame);
      setAnimCount(null);
    };
  }, [sessionUuid, visibleCandles, animationMs]);

  const levels = useMemo(() => parseLevels(draft), [draft]);
  const metrics = useMemo(() => tradeMetrics(levels, pipSize), [levels, pipSize]);
  const clientError = useMemo(() => {
    if (!draft.side || !limits || !Number.isFinite(currentPrice)) return null;
    const err = validateTrade({ side: draft.side, levels, currentPrice, limits, precision });
    return err ? { field: err.field, message: resolveCopy(err.messageKey) } : null;
  }, [draft.side, levels, currentPrice, limits, precision]);
  const serverError = sessionState.fieldError
    ? { field: sessionState.fieldError, message: sessionState.error }
    : null;
  const setupError = clientError || serverError;

  const shownCandles = animCount == null ? visibleCandles : visibleCandles.slice(0, animCount);
  const extremes = useMemo(() => candleExtremes(visibleCandles), [visibleCandles]);
  const liveExtra = useMemo(() => [...extremes, ...finiteLevels(levels)], [extremes, levels]);
  // Freeze the price scale while a line is dragged so the line tracks the finger.
  const playExtra = dragScale || liveExtra;

  const handleStart = async (difficulty) => {
    const diff = difficulty || sessionState.difficulty;
    if (!diff) return;
    dispatch(setDifficultyDraft(diff));
    const result = await dispatch(startSniperSession({ difficulty: diff }));
    if (startSniperSession.fulfilled.match(result)) {
      const uuid = result.payload?.session?.uuid;
      if (uuid) {
        pruneDrafts(uuid);
        if (result.payload?.created) animateUuid.current = uuid;
      }
      setPhase('play');
      refreshStats();
    }
  };

  const handleAbandon = async () => {
    if (!run?.uuid) return;
    if (!window.confirm(resolveCopy('games.sniper.abandonConfirm'))) return;
    const result = await dispatch(abandonSniperRun({ runUuid: run.uuid }));
    if (abandonSniperRun.fulfilled.match(result)) {
      refreshStats();
      setPhase('pick');
    }
  };

  const handleSideChange = (side) => {
    if (!limits || !Number.isFinite(currentPrice)) return;
    const next = defaultLevels({ side, currentPrice, atr: scenario.atr, limits, precision });
    setDraft({
      side,
      entry: formatPrice(next.entry, precision),
      stopLoss: formatPrice(next.stopLoss, precision),
      takeProfit: formatPrice(next.takeProfit, precision),
    });
  };

  const handleFieldChange = (field, value) => {
    setDraft((cur) => ({ ...cur, [field]: value }));
  };

  const handleLineChange = (field, price) => {
    setDraft((cur) => ({ ...cur, [field]: formatPrice(price, precision) }));
  };

  const handleDragState = (dragging) => {
    setDragScale(dragging ? liveExtra : null);
  };

  const handleSubmit = async () => {
    if (!sessionUuid || sessionState.submitting || clientError || !draft.side) return;
    const result = await dispatch(
      submitSniperSession({
        sessionUuid,
        trade: { side: draft.side, ...levels },
      })
    );
    if (submitSniperSession.fulfilled.match(result)) {
      refreshStats();
      return;
    }
    if (result.payload?.status === 422) return;
    const resumed = await dispatch(resumeSniperSession());
    if (resumeSniperSession.fulfilled.match(resumed) && !resumed.payload?.openSession) setPhase('pick');
  };

  const handleReachZero = useCallback(async () => {
    if (!sessionUuid || expireInFlight.current || sessionState.overlayOpen) return;
    expireInFlight.current = true;
    try {
      const result = await dispatch(expireSniperSession({ sessionUuid }));
      if (expireSniperSession.fulfilled.match(result)) {
        refreshStats();
        return;
      }
      if (result.payload?.status === 409) {
        await new Promise((r) => setTimeout(r, GAMES_EXPIRE_GRACE_RETRY_MS));
        const resumed = await dispatch(resumeSniperSession());
        if (resumeSniperSession.fulfilled.match(resumed)) {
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
  }, [dispatch, sessionUuid, refreshStats, sessionState.overlayOpen]);

  const settle = sessionState.lastResult;
  const result = settle?.result || null;
  const resultLevels = useMemo(() => {
    if (!result) return null;
    const input = result.playerInput || {};
    if (input.side) {
      return { side: input.side, levels: parseLevels(input) };
    }
    const saved = readStore(`${SNIPER_DRAFT_PREFIX}${result.sessionUuid}`);
    return saved?.side ? { side: saved.side, levels: parseLevels(saved) } : null;
  }, [result]);
  const zone = result?.reveal?.referenceZone || null;
  const resultExtra = useMemo(() => [
    ...finiteLevels(resultLevels?.levels),
    ...(zone ? [zone.low, zone.high] : []),
  ], [resultLevels, zone]);
  const runCompleted = run?.status === 'completed';

  const onNext = async () => {
    dispatch(closeResultOverlay());
    dispatch(clearActiveRound());
    const diff = (runInProgress ? run.difficulty : null) || sessionState.difficulty;
    if (diff) await handleStart(diff);
    else setPhase('pick');
  };

  const onCloseOverlay = () => {
    dispatch(closeResultOverlay());
    dispatch(clearActiveRound());
    setPhase('pick');
  };

  let resultHeadline = 'games.sniper.outcome.loss';
  if (result?.isTimeout || result?.breakdown?.reason === 'timeout') resultHeadline = 'games.outcome.timeout';
  else if (result?.outcome === 'win') resultHeadline = 'games.sniper.outcome.win';
  else if (result?.outcome === 'draw') resultHeadline = 'games.sniper.outcome.draw';

  const startError = sessionState.errorCode === 'GAME_SCENARIO_UNAVAILABLE'
    ? resolveCopy('games.scenarioUnavailable')
    : sessionState.errorCode === 'GAME_RUN_IN_PROGRESS'
      ? resolveCopy('games.sniper.runInProgress')
      : sessionState.error;

  return (
    <div className="page page--games page--sniper-round">
      <div className="page-head">
        <div>
          <Link className="tiny" to={ROUTES.GAMES}>{resolveCopy('games.backToHub')}</Link>
          <h3>{resolveCopy('games.titles.chartSniper')}</h3>
        </div>
        <StreakBadge
          compact
          currentStreak={settle?.playerStats?.currentStreak ?? sniperStats?.currentStreak ?? 0}
          bestStreak={settle?.playerStats?.bestStreak ?? sniperStats?.bestStreak ?? 0}
        />
      </div>

      {phase === 'boot' || sessionState.loading ? (
        <p className="muted">{resolveCopy('common.loading')}</p>
      ) : null}

      {phase === 'pick' && !sessionState.overlayOpen ? (
        <div className="panel">
          <div className="panel__body">
            {startError ? <p className="form-error">{startError}</p> : null}
            {runInProgress ? (
              <>
                <p className="tiny muted">
                  {resolveCopy('games.sniper.runOn', {
                    difficulty: resolveCopy(`games.difficulty.${run.difficulty}`),
                  })}
                </p>
                <RunProgress run={run} />
                <Can
                  permission={DATA_PERMISSIONS.GAME_PLAY}
                  fallback={<p className="tiny muted">{resolveCopy('games.needPlayPermission')}</p>}
                >
                  <div className="sniper-run-actions">
                    <button
                      type="button"
                      className="btn btn--primary"
                      disabled={sessionState.loading}
                      onClick={() => handleStart(run.difficulty)}
                    >
                      {resolveCopy('games.sniper.continueRun')}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      disabled={sessionState.loading}
                      onClick={handleAbandon}
                    >
                      {resolveCopy('games.sniper.abandonRun')}
                    </button>
                  </div>
                </Can>
              </>
            ) : (
              <>
                <DifficultyPicker
                  difficulties={sniperGame?.difficulties || []}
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
                    {resolveCopy('games.sniper.startRun')}
                  </button>
                </Can>
              </>
            )}
          </div>
        </div>
      ) : null}

      {phase === 'play' && openSession && scenario && !sessionState.overlayOpen ? (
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
            <RunProgress run={run} roundNumber={openSession.roundNumber} />
            <p className="tiny muted mono">
              {resolveCopy('games.sniper.priceLine', {
                price: formatPrice(currentPrice, precision),
                atr: formatPrice(scenario.atr, precision),
              })}
            </p>
            <CandleChart
              candles={shownCandles}
              showNextSlot={false}
              height={CHART_HEIGHT}
              fit
              minSlots={visibleCandles.length}
              extraPrices={playExtra}
              interactive
              ariaLabel={resolveCopy('games.titles.chartSniper')}
            >
              {(scale) => (
                <TradeLinesLayer
                  scale={scale}
                  side={draft.side}
                  levels={levels}
                  currentPrice={currentPrice}
                  limits={limits}
                  precision={precision}
                  disabled={animCount != null || sessionState.submitting}
                  onChange={handleLineChange}
                  onDragStateChange={handleDragState}
                />
              )}
            </CandleChart>
            <Can
              permission={DATA_PERMISSIONS.GAME_PLAY}
              fallback={<p className="tiny muted">{resolveCopy('games.needPlayPermission')}</p>}
            >
              <TradeSetupPanel
                draft={draft}
                metrics={metrics}
                error={setupError}
                precision={precision}
                disabled={animCount != null || sessionState.submitting}
                submitting={sessionState.submitting}
                onSideChange={handleSideChange}
                onFieldChange={handleFieldChange}
                onSubmit={handleSubmit}
              />
            </Can>
            {sessionState.error && !sessionState.fieldError
              && sessionState.errorCode !== 'GAME_SCENARIO_UNAVAILABLE' ? (
                <p className="form-error">{sessionState.error}</p>
              ) : null}
          </div>
        </div>
      ) : null}

      {sessionState.overlayOpen && result ? (
        <ResultOverlay
          settle={settle}
          visibleCandles={visibleCandles}
          headlineKey={resultHeadline}
          chartProps={{ height: CHART_HEIGHT, fit: true, extraPrices: resultExtra }}
          chartOverlay={(scale) => (
            <TradeLinesLayer
              scale={scale}
              side={resultLevels?.side}
              levels={resultLevels?.levels}
              currentPrice={currentPrice}
              limits={limits}
              precision={precision}
              zone={zone}
            />
          )}
          details={(
            <>
              {result.isTimeout ? (
                <p className="tiny muted">{resolveCopy('games.sniper.timeoutNote')}</p>
              ) : null}
              <ScoreBreakdown result={result} precision={precision} bestSide={result.reveal?.bestSide} />
              <RunSummary run={run} />
            </>
          )}
          playAgainLabelKey={runInProgress ? 'games.sniper.nextRound' : 'games.sniper.newRun'}
          onPlayAgain={onNext}
          onChangeDifficulty={runCompleted || !runInProgress ? () => {
            dispatch(closeResultOverlay());
            dispatch(clearActiveRound());
            setPhase('pick');
          } : null}
          onClose={onCloseOverlay}
        />
      ) : null}
    </div>
  );
}

export default SniperRoundPage;
