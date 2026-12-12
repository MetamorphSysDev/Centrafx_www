import { useEffect, useId, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { t } from "./copy";
import {
  riskReward,
  scoreSniper,
  sniperScenario,
  validateSetup,
} from "./engine";
import CandleChart, { formatPrice } from "./CandleChart";
import {
  GameHeader,
  MetaStat,
  prefersReducedMotion,
  QuoteStrip,
  ResultPanel,
  SessionSummary,
  sfx,
  useSession,
} from "./shared";
import { ICONS } from "./icons";

function setupFor(scenario, side) {
  const { entry } = scenario.defaults;
  const a = scenario.atr;
  return side === "buy"
    ? { side, entry, sl: entry - a * 1.5, tp: entry + a * 2.5 }
    : { side, entry, sl: entry + a * 1.5, tp: entry - a * 2.5 };
}

function round(v, digits) {
  return Number(v.toFixed(digits));
}

/** Chart Sniper: choose a side, place Entry / SL / TP on the chart, submit, then watch the rest of the sequence. */
function ChartSniper({
  difficulty,
  rounds: maxRounds,
  onExit,
  onSessionEnd,
  embedded = false,
  title,
  dek,
}) {
  const session = useSession({
    game: "sniper",
    difficulty,
    total: maxRounds,
    metered: !embedded,
  });
  const rounds = session.total;
  const [scenario, setScenario] = useState(() => sniperScenario(difficulty));
  const digits = scenario.instrument.digits;
  const [setup, setSetup] = useState(() => {
    const s = setupFor(scenario, "buy");
    return {
      ...s,
      entry: round(s.entry, digits),
      sl: round(s.sl, digits),
      tp: round(s.tp, digits),
    };
  });
  const [drafts, setDrafts] = useState({});
  const [phase, setPhase] = useState("setup"); // setup → reveal → done
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [revealed, setRevealed] = useState(0);
  const timer = useRef(null);
  const formId = useId();

  const reset = (fresh) => {
    const s = setupFor(fresh, "buy");
    const d = fresh.instrument.digits;
    setScenario(fresh);
    setSetup({
      ...s,
      entry: round(s.entry, d),
      sl: round(s.sl, d),
      tp: round(s.tp, d),
    });
    setDrafts({});
    setError(null);
    setResult(null);
    setRevealed(0);
    setPhase("setup");
  };

  const chooseSide = (side) => {
    if (phase !== "setup" || side === setup.side) return;
    // keep Entry, mirror SL and TP around it
    setSetup((prev) => ({
      side,
      entry: prev.entry,
      sl: round(2 * prev.entry - prev.sl, digits),
      tp: round(2 * prev.entry - prev.tp, digits),
    }));
    setDrafts({});
    setError(null);
  };

  const setLevel = (id, value) => {
    if (phase !== "setup") return;
    setSetup((prev) => ({ ...prev, [id]: value }));
    setDrafts((prev) => ({ ...prev, [id]: undefined }));
    if (error) setError(null);
  };

  const submit = (event) => {
    event.preventDefault();
    const problem = validateSetup(setup);
    if (problem) {
      setError(problem);
      return;
    }
    sfx("lock");
    setResult(scoreSniper(scenario, setup, difficulty));
    setPhase("reveal");
  };

  useEffect(() => {
    if (phase !== "reveal") return undefined;
    const total = scenario.after.length;
    if (prefersReducedMotion()) {
      setRevealed(total);
      return undefined;
    }
    let n = 0;
    timer.current = window.setInterval(() => {
      n += 1;
      setRevealed(n);
      if (n >= total) window.clearInterval(timer.current);
    }, 110);
    return () => window.clearInterval(timer.current);
  }, [phase, scenario]);

  useEffect(() => {
    if (phase === "reveal" && revealed >= scenario.after.length && result) {
      session.record(scenario.id, result);
      setPhase("done");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, revealed]);

  const nextRound = () => {
    session.next();
    if (session.results.length >= rounds) {
      onSessionEnd?.(session);
      return;
    }
    reset(sniperScenario(difficulty));
  };

  const shown = useMemo(
    () =>
      phase === "setup"
        ? scenario.visible
        : [...scenario.visible, ...scenario.after.slice(0, revealed)],
    [phase, scenario, revealed],
  );

  const editable = phase === "setup";
  const levels = [
    {
      id: "tp",
      price: setup.tp,
      tone: "tp",
      label: t("sniper.tp"),
      ariaLabel: t("sniper.tp.long"),
      draggable: editable,
    },
    {
      id: "entry",
      price: setup.entry,
      tone: "entry",
      label: t("sniper.entry"),
      ariaLabel: t("sniper.entry.long"),
      draggable: editable,
    },
    {
      id: "sl",
      price: setup.sl,
      tone: "sl",
      label: t("sniper.sl"),
      ariaLabel: t("sniper.sl.long"),
      draggable: editable,
    },
  ];

  // keep the frame steady while dragging: domain from candles ± 3 ATR, widened only by the levels
  const domain = useMemo(() => {
    const all = [
      ...scenario.visible,
      ...(phase === "setup" ? [] : scenario.after),
    ];
    let lo = Math.min(...all.map((c) => c.l), setup.sl, setup.tp, setup.entry);
    let hi = Math.max(...all.map((c) => c.h), setup.sl, setup.tp, setup.entry);
    lo = Math.min(
      lo,
      Math.min(...scenario.visible.map((c) => c.l)) - scenario.atr * 1.2,
    );
    hi = Math.max(
      hi,
      Math.max(...scenario.visible.map((c) => c.h)) + scenario.atr * 1.2,
    );
    const pad = (hi - lo) * 0.04;
    return [lo - pad, hi + pad];
  }, [scenario, phase, setup]);

  const { risk, reward, rr } = riskReward(setup);
  const pip = scenario.instrument.pip;
  const finished = session.results.length >= rounds && session.round > rounds;

  return (
    <div
      className={clsx(
        "arena-game arena-game--sniper",
        embedded && "arena-game--embedded",
      )}
    >
      <GameHeader
        title={title || t("game.sniper")}
        dek={dek || t("game.sniper.dek")}
        icon={ICONS.sniper}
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
        <section className="plane arena-board">
          <QuoteStrip
            instrument={scenario.instrument}
            candles={scenario.visible}
          />
          <CandleChart
            candles={shown}
            digits={digits}
            symbol={scenario.instrument.symbol}
            height={360}
            slots={scenario.visible.length + scenario.after.length + 1}
            revealFrom={phase === "setup" ? null : scenario.visible.length}
            levels={levels}
            onLevelChange={setLevel}
            domain={domain}
            step={pip}
          />
          <p className="arena-board__foot">
            {editable ? t("sniper.drag") : t("sniper.fillRule")}
          </p>
        </section>

        <aside className="plane arena-controls">
          {finished ? (
            <SessionSummary
              session={session}
              onAgain={() => {
                session.restart();
                reset(sniperScenario(difficulty));
              }}
              onExit={onExit}
            />
          ) : phase === "done" && result ? (
            <ResultPanel
              result={result}
              title={t(`sniper.title.${result.reason}`)}
              reason={t(`sniper.reason.${result.reason}`)}
              breakdown={result.breakdown}
              total={result.score}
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
            <form
              id={formId}
              className="arena-ticket"
              onSubmit={submit}
              noValidate
            >
              <div
                className="arena-side"
                role="radiogroup"
                aria-label={t("sniper.side")}
              >
                {["buy", "sell"].map((side) => (
                  <button
                    key={side}
                    type="button"
                    role="radio"
                    aria-checked={setup.side === side}
                    className={clsx(
                      "arena-side__btn",
                      `arena-side__btn--${side}`,
                      setup.side === side && "is-on",
                    )}
                    onClick={() => chooseSide(side)}
                    disabled={!editable}
                  >
                    <span className="arena-side__icon">
                      {side === "buy" ? ICONS.up : ICONS.down}
                    </span>
                    {t(`sniper.${side}`)}
                  </button>
                ))}
              </div>

              <div className="arena-levels">
                {["entry", "sl", "tp"].map((id) => (
                  <label
                    key={id}
                    className={clsx("arena-field", `arena-field--${id}`)}
                  >
                    <span className="arena-field__label">
                      {t(`sniper.${id}.long`)}
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={drafts[id] ?? setup[id].toFixed(digits)}
                      onChange={(event) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [id]: event.target.value,
                        }))
                      }
                      onBlur={(event) => {
                        const v = Number(
                          String(event.target.value).replace(",", "."),
                        );
                        const ref =
                          scenario.visible[scenario.visible.length - 1].c;
                        // ignore typos far from the market (more than 20% away)
                        if (
                          Number.isFinite(v) &&
                          v > 0 &&
                          Math.abs(v - ref) / ref <= 0.2
                        )
                          setLevel(id, round(v, digits));
                        else
                          setDrafts((prev) => ({ ...prev, [id]: undefined }));
                      }}
                      readOnly={!editable}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? `${formId}-err` : undefined}
                    />
                  </label>
                ))}
              </div>

              <dl className="arena-rr">
                <div>
                  <dt>{t("sniper.risk")}</dt>
                  <dd>{t("sniper.pips", { n: (risk / pip).toFixed(1) })}</dd>
                </div>
                <div>
                  <dt>{t("sniper.reward")}</dt>
                  <dd>{t("sniper.pips", { n: (reward / pip).toFixed(1) })}</dd>
                </div>
                <div>
                  <dt>{t("sniper.rr")}</dt>
                  <dd className={rr >= 1.5 ? "is-good" : undefined}>
                    {rr.toFixed(2)}
                  </dd>
                </div>
              </dl>

              {error ? (
                <p className="arena-error" id={`${formId}-err`} role="alert">
                  {t(error)}
                </p>
              ) : null}

              <button
                type="submit"
                className="arena-btn arena-btn--primary arena-btn--block"
                disabled={!editable}
              >
                <span className="arena-btn__icon">{ICONS.sniper}</span>
                {editable ? t("sniper.submit") : t("sniper.revealing")}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

export default ChartSniper;
