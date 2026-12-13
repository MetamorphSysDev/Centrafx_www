import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import clsx from "clsx";
import { t } from "./copy";
import {
  applyResult,
  attemptsLeft,
  DIFFICULTIES,
  minutesToReset,
  RULE_VERSION,
  spendAttempt,
} from "./engine";

/** ranked: only clients earn points and use daily attempts; everyone else plays a preview. */
export const ArenaContext = createContext({ ranked: true });
export const useArena = () => useContext(ArenaContext);
import { formatPrice } from "./CandleChart";

// ---------- sound (short Web Audio tones; off switch is remembered) ----------
const SOUND_KEY = "tikker.arena.sound";
let audio = null;

export function soundEnabled() {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(on) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable */
  }
}

const TONES = {
  tick: [[880, 0.04]],
  lock: [[520, 0.06]],
  win: [
    [660, 0.08],
    [880, 0.08],
    [1175, 0.14],
  ],
  loss: [
    [330, 0.12],
    [247, 0.18],
  ],
  draw: [[440, 0.1]],
};

export function sfx(kind) {
  if (!soundEnabled() || typeof window === "undefined") return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    let at = audio.currentTime;
    (TONES[kind] || TONES.tick).forEach(([freq, dur]) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.08, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + dur + 0.02);
      at += dur;
    });
  } catch {
    /* audio unavailable */
  }
}

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

// ---------- formatting ----------
export function signed(n) {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return "0";
}

export function pointsLabel(points) {
  const sign = points > 0 ? "+" : points < 0 ? "−" : "";
  return t("arena.points", { sign, n: Math.abs(points) });
}

// ---------- a session of rounds: applies each result once and keeps the tally ----------
export function useSession({
  game,
  difficulty,
  total,
  onRecord,
  metered = false,
}) {
  const { ranked } = useArena();
  const limited = metered && ranked;
  const capFor = useCallback(
    () => (limited ? Math.min(total, attemptsLeft(game)) : total),
    [limited, total, game],
  );
  const [cap, setCap] = useState(capFor);
  const [round, setRound] = useState(1);
  const [results, setResults] = useState([]);

  const record = useCallback(
    (scenarioId, result) => {
      if (ranked)
        applyResult({
          scenarioId,
          game,
          difficulty,
          outcome: result.outcome,
          points: result.points,
          score: result.score,
        });
      if (limited) spendAttempt(game);
      setResults((prev) => [...prev, { scenarioId, ...result }]);
      onRecord?.(result);
      sfx(
        result.outcome === "win"
          ? "win"
          : result.outcome === "draw"
            ? "draw"
            : "loss",
      );
    },
    [game, difficulty, onRecord, ranked, limited],
  );

  const next = useCallback(() => setRound((r) => r + 1), []);
  const restart = useCallback(() => {
    setCap(capFor());
    setRound(1);
    setResults([]);
  }, [capFor]);

  const wins = results.filter((r) => r.outcome === "win").length;
  const points =
    Math.round(results.reduce((sum, r) => sum + r.points, 0) * 10) / 10;
  let streak = 0;
  for (
    let i = results.length - 1;
    i >= 0 && results[i].outcome === "win";
    i -= 1
  )
    streak += 1;
  const done = results.length >= cap && round >= cap;
  return {
    game,
    limited,
    round,
    total: cap,
    results,
    record,
    next,
    restart,
    wins,
    points,
    streak,
    done,
  };
}

/** "Resets in 5h 12m" until Beirut midnight. */
export function resetLabel() {
  const m = minutesToReset();
  return t("arena.limit.reset", { h: Math.floor(m / 60), m: m % 60 });
}

export function OutOfAttempts({ game, onExit }) {
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <section
      className="plane arena-result arena-result--limit"
      aria-live="polite"
    >
      <h2 className="arena-result__title" ref={ref} tabIndex={-1}>
        {t("arena.limit.title")}
      </h2>
      <p className="arena-result__reason">
        {t("arena.limit.body", {
          n: game === "boss" ? 3 : 5,
          game: t(`game.${game}`),
        })}{" "}
        {resetLabel()}
      </p>
      <div className="arena-result__actions">
        <button
          type="button"
          className="arena-btn arena-btn--primary"
          onClick={onExit}
        >
          {t("arena.toArena")}
        </button>
      </div>
    </section>
  );
}

// ---------- countdown ring ----------
export function useCountdown(seconds, running, onExpire) {
  const [left, setLeft] = useState(seconds);
  const expireRef = useRef(onExpire);
  expireRef.current = onExpire;

  useEffect(() => {
    setLeft(seconds);
  }, [seconds]);

  useEffect(() => {
    if (!running) return undefined;
    const started = Date.now();
    const startLeft = left;
    const id = window.setInterval(() => {
      const remaining = Math.max(0, startLeft - (Date.now() - started) / 1000);
      setLeft(remaining);
      if (
        remaining <= 3 &&
        remaining > 0 &&
        Math.abs(remaining - Math.round(remaining)) < 0.06
      )
        sfx("tick");
      if (remaining <= 0) {
        window.clearInterval(id);
        expireRef.current?.();
      }
    }, 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  return [left, setLeft];
}

export function CountdownRing({ left, total, size = 72 }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const share = total > 0 ? left / total : 0;
  const whole = Math.ceil(left);
  return (
    <div
      className={clsx("arena-ring", share <= 0.3 && "arena-ring--low")}
      style={{ width: size, height: size }}
      role="timer"
      aria-live="off"
      aria-label={t("arena.secondsLeft", { n: whole })}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
      >
        <circle
          className="arena-ring__track"
          cx={size / 2}
          cy={size / 2}
          r={r}
        />
        <circle
          className="arena-ring__value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - share)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="arena-ring__num">
        {whole}
        <small>s</small>
      </span>
    </div>
  );
}

export function TimeBar({ left, total, label }) {
  const share = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  return (
    <div
      className={clsx("arena-timebar", share <= 0.3 && "arena-timebar--low")}
      role="timer"
      aria-label={t("arena.secondsLeft", { n: Math.ceil(left) })}
    >
      <span className="arena-timebar__label">{label}</span>
      <strong className="arena-timebar__num">
        {t("arena.seconds", { n: Math.ceil(left) })}
      </strong>
      <span className="arena-timebar__track" aria-hidden="true">
        <span
          className="arena-timebar__fill"
          style={{ transform: `scaleX(${share})` }}
        />
      </span>
    </div>
  );
}

// ---------- header for a game screen ----------
export function GameHeader({ title, dek, icon, children }) {
  return (
    <header className="arena-gamehead">
      <span className="arena-gamehead__icon" aria-hidden="true">
        {icon}
      </span>
      <div className="arena-gamehead__copy">
        <h1 className="arena-gamehead__title">{title}</h1>
        <p className="arena-gamehead__dek">{dek}</p>
      </div>
      {children ? <div className="arena-gamehead__meta">{children}</div> : null}
    </header>
  );
}

export function MetaStat({ label, value, tone }) {
  return (
    <div className="arena-meta">
      <span className="arena-meta__label">{label}</span>
      <strong className={clsx("arena-meta__value", tone && `is-${tone}`)}>
        <bdi>{value}</bdi>
      </strong>
    </div>
  );
}

/** Instrument strip: symbol, last, change, high, low. */
export function QuoteStrip({ instrument, candles }) {
  if (!candles?.length) return null;
  const first = candles[0];
  const last = candles[candles.length - 1];
  const change = last.c - first.o;
  const pct = (change / first.o) * 100;
  const high = Math.max(...candles.map((c) => c.h));
  const low = Math.min(...candles.map((c) => c.l));
  const tone = change >= 0 ? "up" : "down";
  return (
    <dl className="arena-quote">
      <div className="arena-quote__cell arena-quote__cell--sym">
        <dt>{t("arena.instrument")}</dt>
        <dd>{instrument.symbol}</dd>
      </div>
      <div className="arena-quote__cell">
        <dt>{t("arena.last")}</dt>
        <dd>{formatPrice(last.c, instrument.digits)}</dd>
      </div>
      <div className="arena-quote__cell">
        <dt>{t("arena.change")}</dt>
        <dd className={`is-${tone}`}>
          <span dir="ltr">{`${change >= 0 ? "+" : "−"}${formatPrice(Math.abs(change), instrument.digits)}`}</span>
          <small
            className="arena-sub"
            dir="ltr"
          >{`${change >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(2)}%`}</small>
        </dd>
      </div>
      <div className="arena-quote__cell arena-quote__cell--hl">
        <dt>{t("arena.high")}</dt>
        <dd>{formatPrice(high, instrument.digits)}</dd>
      </div>
      <div className="arena-quote__cell arena-quote__cell--hl">
        <dt>{t("arena.low")}</dt>
        <dd>{formatPrice(low, instrument.digits)}</dd>
      </div>
    </dl>
  );
}

/** Outcome card: verdict, points, reason, optional breakdown, next step. */
export function ResultPanel({
  title,
  result,
  reason,
  breakdown,
  total,
  onNext,
  nextLabel,
  onExit,
  difficulty,
}) {
  const headingRef = useRef(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  const outcome = result.outcome;
  const tone = outcome === "win" ? "win" : outcome === "draw" ? "draw" : "loss";
  return (
    <section
      className={clsx("arena-result", `arena-result--${tone}`)}
      aria-live="polite"
    >
      <div className="arena-result__head">
        <span className="arena-result__badge" aria-hidden="true">
          {tone === "win" ? "✓" : tone === "draw" ? "=" : "✕"}
        </span>
        <div>
          <h2 className="arena-result__title" ref={headingRef} tabIndex={-1}>
            {title || t(`arena.outcome.${outcome}`)}
          </h2>
          <p className="arena-result__reason">{reason}</p>
        </div>
        <strong className="arena-result__points">
          {pointsLabel(result.points)}
        </strong>
      </div>
      {breakdown?.length ? (
        <dl className="arena-result__breakdown">
          {breakdown.map((row) => (
            <div key={row.key} className="arena-result__row">
              <dt>{t(row.key)}</dt>
              <dd>
                <span className="arena-result__bar" aria-hidden="true">
                  <span
                    style={{
                      transform: `scaleX(${row.max ? row.value / row.max : 0})`,
                    }}
                  />
                </span>
                <span className="arena-result__num">
                  {row.value}/{row.max}
                </span>
              </dd>
            </div>
          ))}
          {total != null ? (
            <div className="arena-result__row arena-result__row--total">
              <dt>{t("sniper.score.total")}</dt>
              <dd>
                <span className="arena-result__num">{total}/100</span>
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      <div className="arena-result__actions">
        <button
          type="button"
          className="arena-btn arena-btn--primary"
          onClick={onNext}
        >
          {nextLabel || t("arena.next")}
        </button>
        {onExit ? (
          <button
            type="button"
            className="arena-btn arena-btn--ghost"
            onClick={onExit}
          >
            {t("arena.toArena")}
          </button>
        ) : null}
      </div>
      <p className="arena-result__foot">
        {t(`arena.difficulty.${difficulty}`)} ·{" "}
        {t("arena.rule", { v: RULE_VERSION })}
      </p>
    </section>
  );
}

export function SessionSummary({ session, onAgain, onExit }) {
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <section className="arena-result arena-result--summary" aria-live="polite">
      <h2 className="arena-result__title" ref={ref} tabIndex={-1}>
        {t("arena.sessionDone")}
      </h2>
      <p className="arena-result__reason">
        {t("arena.sessionSummary", {
          wins: session.wins,
          total: session.total,
          points: signed(session.points),
        })}
      </p>
      <ol className="arena-pips" aria-hidden="true">
        {session.results.map((r) => (
          <li
            key={r.scenarioId}
            className={`arena-pip arena-pip--${r.outcome === "win" ? "win" : r.outcome === "draw" ? "draw" : "loss"}`}
          />
        ))}
      </ol>
      {session.limited && attemptsLeft(session.game) === 0 ? (
        <p className="arena-note arena-note--limit">
          {t("arena.limit.done")} {resetLabel()}
        </p>
      ) : null}
      <div className="arena-result__actions">
        {session.limited && attemptsLeft(session.game) === 0 ? null : (
          <button
            type="button"
            className="arena-btn arena-btn--primary"
            onClick={onAgain}
          >
            {t("arena.again")}
          </button>
        )}
        <button
          type="button"
          className="arena-btn arena-btn--ghost"
          onClick={onExit}
        >
          {t("arena.toArena")}
        </button>
      </div>
    </section>
  );
}

export function difficultyFor(id) {
  return DIFFICULTIES[id] || DIFFICULTIES.easy;
}
