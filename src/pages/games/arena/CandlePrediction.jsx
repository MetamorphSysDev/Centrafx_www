import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { t } from "./copy";
import { candleScenario, scoreCandle } from "./engine";
import CandleChart, { formatPrice } from "./CandleChart";
import {
  CountdownRing,
  GameHeader,
  MetaStat,
  ResultPanel,
  SessionSummary,
  sfx,
  useCountdown,
  useSession,
} from "./shared";
import { ICONS } from "./icons";

/**
 * Candle Prediction: history with the next candle hidden, a countdown, Bullish or Bearish.
 * The hidden candle joins the chart only after the answer locks or the time runs out.
 */
function CandlePrediction({
  difficulty,
  rounds: maxRounds,
  onExit,
  onSessionEnd,
  embedded = false,
  title,
  dek,
}) {
  const session = useSession({
    game: "candle",
    difficulty,
    total: maxRounds,
    metered: !embedded,
  });
  const rounds = session.total;
  const [scenario, setScenario] = useState(() => candleScenario(difficulty));
  const [phase, setPhase] = useState("ready"); // ready → live → revealed
  const [choice, setChoice] = useState(null);
  const [result, setResult] = useState(null);

  const lock = useCallback(
    (picked) => {
      if (phase !== "live") return;
      sfx("lock");
      const scored = scoreCandle(scenario, picked, difficulty);
      setChoice(picked);
      setResult(scored);
      setPhase("revealed");
      session.record(scenario.id, scored);
    },
    [phase, scenario, difficulty, session],
  );

  const [left] = useCountdown(scenario.seconds, phase === "live", () =>
    lock(null),
  );

  useEffect(() => {
    if (phase !== "live") return undefined;
    const onKey = (event) => {
      if (event.target.closest("input, textarea, select")) return;
      if (event.key === "ArrowUp" || event.key.toLowerCase() === "b")
        lock("bullish");
      if (event.key === "ArrowDown" || event.key.toLowerCase() === "s")
        lock("bearish");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, lock]);

  const nextRound = () => {
    if (session.results.length >= rounds) {
      session.next();
      onSessionEnd?.(session);
      return;
    }
    session.next();
    setScenario(candleScenario(difficulty));
    setChoice(null);
    setResult(null);
    setPhase("live");
  };

  const shown = useMemo(
    () =>
      phase === "revealed"
        ? [...scenario.visible, scenario.hidden]
        : scenario.visible,
    [phase, scenario],
  );
  const ref =
    phase === "revealed"
      ? scenario.hidden
      : scenario.visible[scenario.visible.length - 1];
  const digits = scenario.instrument.digits;
  const finished = session.results.length >= rounds && session.round > rounds;

  const reasonText = result
    ? result.reason === "doji" || result.reason === "timeout"
      ? t(`candle.reason.${result.reason}`)
      : t(`candle.reason.${result.reason}`, {
          dir: t(`candle.dir.${scenario.answer}`),
        })
    : "";

  return (
    <div
      className={clsx(
        "arena-game arena-game--candle",
        embedded && "arena-game--embedded",
      )}
    >
      <GameHeader
        title={title || t("game.candle")}
        dek={dek || t("game.candle.dek")}
        icon={ICONS.candle}
      >
        <MetaStat
          label={t("arena.round", {
            n: Math.min(session.round, rounds),
            total: rounds,
          })}
          value={signedPoints(session.points)}
        />
        <div
          className="arena-streak"
          aria-label={`${t("candle.streak")}: ${session.streak}`}
        >
          <span className="arena-streak__icon" aria-hidden="true">
            {ICONS.flame}
          </span>
          <span className="arena-streak__label">{t("arena.streak")}</span>
          <strong className="arena-streak__num">{session.streak}</strong>
        </div>
      </GameHeader>

      <div className="arena-stage">
        <section
          className="plane arena-board"
          aria-label={scenario.instrument.symbol}
        >
          <div className="arena-board__top">
            <strong className="arena-board__sym">
              {scenario.instrument.symbol}
            </strong>
            <span className="arena-board__px">
              {formatPrice(ref.c, digits)}
            </span>
            <span className="arena-board__tf">15m</span>
          </div>
          <CandleChart
            candles={shown}
            digits={digits}
            symbol={scenario.instrument.symbol}
            height={300}
            slots={scenario.visible.length + 3}
            hiddenSlot={phase !== "revealed"}
            revealFrom={phase === "revealed" ? scenario.visible.length : null}
          />
          <dl className="arena-ohlc">
            {[
              ["arena.open", ref.o],
              ["arena.high", ref.h],
              ["arena.low", ref.l],
              ["arena.close", ref.c],
            ].map(([key, value]) => (
              <div key={key}>
                <dt>{t(key)}</dt>
                <dd>{formatPrice(value, digits)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <aside className="plane arena-controls">
          {finished ? (
            <SessionSummary
              session={session}
              onAgain={() => {
                session.restart();
                setScenario(candleScenario(difficulty));
                setPhase("ready");
                setResult(null);
                setChoice(null);
              }}
              onExit={onExit}
            />
          ) : phase === "revealed" && result ? (
            <ResultPanel
              result={result}
              reason={reasonText}
              difficulty={difficulty}
              onNext={nextRound}
              nextLabel={
                session.results.length >= rounds
                  ? t("arena.sessionDone")
                  : undefined
              }
              onExit={embedded ? null : onExit}
            />
          ) : (
            <>
              <div className="arena-ask">
                <CountdownRing
                  left={phase === "live" ? left : scenario.seconds}
                  total={scenario.seconds}
                />
                <p className="arena-ask__text">{t("candle.ask")}</p>
              </div>
              {phase === "ready" ? (
                <button
                  type="button"
                  className="arena-btn arena-btn--primary arena-btn--block"
                  onClick={() => setPhase("live")}
                >
                  {t("candle.start")}
                </button>
              ) : (
                <div className="arena-duo">
                  <button
                    type="button"
                    className="arena-call arena-call--up"
                    onClick={() => lock("bullish")}
                    aria-keyshortcuts="ArrowUp B"
                  >
                    <span className="arena-call__icon">{ICONS.up}</span>
                    {t("candle.bullish")}
                  </button>
                  <button
                    type="button"
                    className="arena-call arena-call--down"
                    onClick={() => lock("bearish")}
                    aria-keyshortcuts="ArrowDown S"
                  >
                    <span className="arena-call__icon">{ICONS.down}</span>
                    {t("candle.bearish")}
                  </button>
                </div>
              )}
              <p className="arena-note">{t("candle.note")}</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function signedPoints(n) {
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}`;
}

export default CandlePrediction;
