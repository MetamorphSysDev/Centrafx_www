import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { t } from "./copy";
import { scoreTrap, trapScenario } from "./engine";
import CandleChart, { formatPrice } from "./CandleChart";
import {
  GameHeader,
  MetaStat,
  prefersReducedMotion,
  ResultPanel,
  SessionSummary,
  sfx,
  TimeBar,
  useCountdown,
  useSession,
} from "./shared";
import { ICONS } from "./icons";

/** Market Trap: a chart that has just crossed a key level. Real breakout or fake? Then replay the lookahead window. */
function MarketTrap({
  difficulty,
  rounds: maxRounds,
  onExit,
  onSessionEnd,
  embedded = false,
  title,
  dek,
}) {
  const session = useSession({
    game: "trap",
    difficulty,
    total: maxRounds,
    metered: !embedded,
  });
  const rounds = session.total;
  const [scenario, setScenario] = useState(() => trapScenario(difficulty));
  const [phase, setPhase] = useState("live"); // live → replay → done
  const [result, setResult] = useState(null);
  const [revealed, setRevealed] = useState(0);
  const timer = useRef(null);

  const lock = useCallback(
    (picked) => {
      if (phase !== "live") return;
      sfx("lock");
      setResult({ ...scoreTrap(scenario, picked, difficulty), picked });
      setPhase("replay");
    },
    [phase, scenario, difficulty],
  );

  const [left] = useCountdown(scenario.seconds, phase === "live", () =>
    lock(null),
  );

  // replay the lookahead candles one by one, then score
  useEffect(() => {
    if (phase !== "replay") return undefined;
    const total = scenario.after.length;
    if (prefersReducedMotion()) {
      setRevealed(total);
    } else {
      let n = 0;
      timer.current = window.setInterval(() => {
        n += 1;
        setRevealed(n);
        if (n >= total) window.clearInterval(timer.current);
      }, 140);
    }
    return () => window.clearInterval(timer.current);
  }, [phase, scenario]);

  useEffect(() => {
    if (phase === "replay" && revealed >= scenario.after.length && result) {
      session.record(scenario.id, result);
      setPhase("done");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, revealed]);

  const shown = useMemo(
    () =>
      phase === "live"
        ? scenario.visible
        : [...scenario.visible, ...scenario.after.slice(0, revealed)],
    [phase, scenario, revealed],
  );

  const reset = (fresh) => {
    setScenario(fresh);
    setResult(null);
    setRevealed(0);
    setPhase("live");
  };

  const nextRound = () => {
    session.next();
    if (session.results.length >= rounds) {
      onSessionEnd?.(session);
      return;
    }
    reset(trapScenario(difficulty));
  };

  const digits = scenario.instrument.digits;
  const finished = session.results.length >= rounds && session.round > rounds;
  const last = shown[shown.length - 1];
  const levelLabel = `${t("trap.level")} ${formatPrice(scenario.level, digits)}`;

  return (
    <div
      className={clsx(
        "arena-game arena-game--trap",
        embedded && "arena-game--embedded",
      )}
    >
      <GameHeader
        title={title || t("game.trap")}
        dek={dek || t("game.trap.dek")}
        icon={ICONS.trap}
      >
        <MetaStat
          label={t("arena.round", {
            n: Math.min(session.round, rounds),
            total: rounds,
          })}
          value={`${session.points > 0 ? "+" : session.points < 0 ? "−" : ""}${Math.abs(session.points)}`}
        />
        <MetaStat label={t("arena.streak")} value={session.streak} />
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
              {formatPrice(last.c, digits)}
            </span>
            <span className="arena-board__tf">15m</span>
            <span className="arena-tag">{t(`trap.${scenario.side}`)}</span>
          </div>
          <CandleChart
            candles={shown}
            digits={digits}
            symbol={scenario.instrument.symbol}
            height={320}
            slots={scenario.visible.length + scenario.after.length + 1}
            revealFrom={phase === "live" ? null : scenario.visible.length}
            levels={[
              {
                id: "key",
                price: scenario.level,
                tone: "key",
                label: levelLabel,
              },
            ]}
          />
          {phase !== "live" ? (
            <p className="arena-board__foot">
              {t("trap.lookahead", { n: scenario.after.length })}
            </p>
          ) : null}
        </section>

        <aside className="plane arena-controls">
          {finished ? (
            <SessionSummary
              session={session}
              onAgain={() => {
                session.restart();
                reset(trapScenario(difficulty));
              }}
              onExit={onExit}
            />
          ) : phase === "done" && result ? (
            <ResultPanel
              result={result}
              reason={t(scenario.explain, {
                closes: scenario.stats.closesBeyond,
                n: scenario.stats.lookahead,
              })}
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
              <p className="arena-ask__text arena-ask__text--lead">
                {t("trap.ask")}
              </p>
              <div
                className="arena-choice"
                role="group"
                aria-label={t("trap.call")}
              >
                {["real", "fake"].map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={clsx(
                      "arena-option",
                      result?.picked === id && "is-picked",
                    )}
                    onClick={() => lock(id)}
                    disabled={phase !== "live"}
                    aria-pressed={result?.picked === id}
                  >
                    <span className="arena-option__icon">
                      {id === "real" ? ICONS.up : ICONS.down}
                    </span>
                    <span className="arena-option__copy">
                      <strong>{t(`trap.${id}`)}</strong>
                      <span>{t(`trap.${id}.dek`)}</span>
                    </span>
                  </button>
                ))}
              </div>
              <TimeBar
                left={phase === "live" ? left : 0}
                total={scenario.seconds}
                label={t("trap.call")}
              />
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

export default MarketTrap;
