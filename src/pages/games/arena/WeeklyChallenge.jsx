import { useEffect, useId, useMemo, useState } from "react";
import clsx from "clsx";
import { intlLocale } from "@/i18n/locale";
import { t } from "./copy";
import { readWeekly, saveWeekly, weeklyScenario } from "./engine";
import CandleChart, { formatPrice } from "./CandleChart";
import { GameHeader, sfx } from "./shared";
import { ICONS } from "./icons";

const SYMBOLS = ["XAUUSD", "EURUSD", "US500", "NAS100"];

export function beirutTime(date) {
  const text = new Intl.DateTimeFormat(intlLocale(), {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Beirut",
  }).format(date);
  return t("weekly.beirut", { time: text });
}

function timeLeft(ms) {
  const total = Math.max(0, Math.floor(ms / 60000));
  return t("weekly.time", {
    d: Math.floor(total / 1440),
    h: String(Math.floor((total % 1440) / 60)).padStart(2, "0"),
    m: String(total % 60).padStart(2, "0"),
  });
}

function useNow(every = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(id);
  }, [every]);
  return now;
}

/** Friday Close Challenge with its Monday Opening Gap mode. Weekly competition; settles on the reference feed. */
function WeeklyChallenge() {
  const [mode, setMode] = useState("friday");
  const [symbol, setSymbol] = useState("XAUUSD");
  const scenario = useMemo(() => weeklyScenario(symbol), [symbol]);
  const { instrument, candles, cutoff, last } = scenario;
  const digits = instrument.digits;
  const now = useNow();
  const locked = now >= cutoff.getTime();
  const entryId = `${scenario.id}-${mode}`;
  const [saved, setSaved] = useState(() => readWeekly());
  const existing = saved[entryId];

  const [price, setPrice] = useState("");
  const [gapDir, setGapDir] = useState("up");
  const [gapSize, setGapSize] = useState("");
  const [error, setError] = useState(null);
  const [justSaved, setJustSaved] = useState(false);
  const formId = useId();

  useEffect(() => {
    setPrice(
      existing?.price != null
        ? Number(existing.price).toFixed(digits)
        : (last + instrument.step * 4).toFixed(digits),
    );
    setGapDir(existing?.dir || "up");
    setGapSize(existing?.size != null ? String(existing.size) : "");
    setError(null);
    setJustSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryId]);

  const predicted = Number(String(price).replace(",", "."));
  const move = Number.isFinite(predicted) ? predicted - last : NaN;
  const movePct = (move / last) * 100;

  const submit = (event) => {
    event.preventDefault();
    if (locked) return;
    let entry;
    if (mode === "friday") {
      if (!Number.isFinite(predicted) || predicted <= 0) {
        setError("weekly.invalid");
        return;
      }
      entry = { id: entryId, price: Number(predicted.toFixed(digits)) };
    } else {
      const size = Number(String(gapSize).replace(",", "."));
      if (!Number.isFinite(size) || size < 0) {
        setError("weekly.invalid");
        return;
      }
      entry = { id: entryId, dir: gapDir, size };
    }
    setError(null);
    setSaved(
      saveWeekly({
        ...entry,
        at: existing?.at || Date.now(),
        editedAt: Date.now(),
        symbol,
        mode,
      }),
    );
    setJustSaved(true);
    sfx("lock");
  };

  const chartLevels =
    mode === "friday" && Number.isFinite(predicted) && predicted > 0
      ? [
          {
            id: "pred",
            price: predicted,
            tone: "entry",
            label: t("weekly.yourPrediction"),
          },
        ]
      : [];

  return (
    <div className="arena-game arena-game--weekly">
      <GameHeader
        title={t("game.weekly")}
        dek={t("game.weekly.dek")}
        icon={ICONS.weekly}
      />

      <div className="arena-modes" role="tablist" aria-label={t("weekly.mode")}>
        {["friday", "monday"].map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            className={clsx("arena-modes__tab", mode === id && "is-on")}
            onClick={() => setMode(id)}
          >
            <strong>{t(`weekly.${id}`)}</strong>
            <span>{t(`weekly.${id}.dek`)}</span>
          </button>
        ))}
      </div>

      <div className="arena-stage">
        <section className="plane arena-board">
          <dl className="arena-facts">
            <div>
              <dt>{t("weekly.deadline")}</dt>
              <dd className="is-accent">{beirutTime(cutoff)}</dd>
            </div>
            <div>
              <dt>{t("weekly.timeLeft")}</dt>
              <dd>
                {locked ? t("weekly.locked") : timeLeft(cutoff.getTime() - now)}
              </dd>
            </div>
            <div>
              <dt>{t("weekly.status")}</dt>
              <dd>
                <span
                  className={clsx(
                    "arena-tag",
                    locked ? "arena-tag--muted" : "arena-tag--live",
                  )}
                >
                  {locked ? t("weekly.locked") : t("weekly.active")}
                </span>
              </dd>
            </div>
          </dl>

          <div className="arena-board__top">
            <label className="arena-select">
              <span className="sr-only">{t("arena.instrument")}</span>
              <select
                value={symbol}
                onChange={(event) => setSymbol(event.target.value)}
                dir="ltr"
              >
                {SYMBOLS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <span className="arena-board__px">{formatPrice(last, digits)}</span>
            <span className="arena-board__tf">1W</span>
          </div>
          <CandleChart
            candles={candles}
            digits={digits}
            symbol={symbol}
            height={300}
            timeMode="week"
            levels={chartLevels}
          />
        </section>

        <aside className="plane arena-controls">
          <form className="arena-ticket" onSubmit={submit} noValidate>
            {mode === "friday" ? (
              <>
                <label className="arena-field arena-field--big">
                  <span className="arena-field__label">
                    {t("weekly.ask", { symbol })}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={price}
                    onChange={(event) => {
                      setPrice(event.target.value);
                      setJustSaved(false);
                    }}
                    readOnly={locked}
                    aria-invalid={Boolean(error)}
                    aria-describedby={`${formId}-help${error ? ` ${formId}-err` : ""}`}
                  />
                  <span className="arena-field__help" id={`${formId}-help`}>
                    {t("weekly.priceHelp", {
                      n: digits,
                      example: (last + instrument.step * 2).toFixed(digits),
                    })}
                  </span>
                </label>
                <dl className="arena-rr">
                  <div>
                    <dt>{t("weekly.reference")}</dt>
                    <dd>{formatPrice(last, digits)}</dd>
                  </div>
                  <div>
                    <dt>{t("weekly.yourPrediction")}</dt>
                    <dd>
                      {Number.isFinite(predicted)
                        ? formatPrice(predicted, digits)
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("weekly.implied")}</dt>
                    <dd
                      className={
                        Number.isFinite(move)
                          ? move >= 0
                            ? "is-up"
                            : "is-down"
                          : undefined
                      }
                    >
                      {Number.isFinite(move) ? (
                        <>
                          <span dir="ltr">{`${move >= 0 ? "+" : "−"}${formatPrice(Math.abs(move), digits)}`}</span>
                          <small
                            className="arena-sub"
                            dir="ltr"
                          >{`${move >= 0 ? "+" : "−"}${Math.abs(movePct).toFixed(2)}%`}</small>
                        </>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                </dl>
              </>
            ) : (
              <>
                <p className="arena-field__label">
                  {t("weekly.gapAsk", { symbol })}
                </p>
                <div
                  className="arena-side"
                  role="radiogroup"
                  aria-label={t("weekly.gapAsk", { symbol })}
                >
                  {["up", "down"].map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      role="radio"
                      aria-checked={gapDir === dir}
                      className={clsx(
                        "arena-side__btn",
                        `arena-side__btn--${dir === "up" ? "buy" : "sell"}`,
                        gapDir === dir && "is-on",
                      )}
                      onClick={() => {
                        setGapDir(dir);
                        setJustSaved(false);
                      }}
                      disabled={locked}
                    >
                      <span className="arena-side__icon">
                        {dir === "up" ? ICONS.up : ICONS.down}
                      </span>
                      {t(dir === "up" ? "weekly.gapUp" : "weekly.gapDown")}
                    </button>
                  ))}
                </div>
                <label className="arena-field">
                  <span className="arena-field__label">
                    {t("weekly.gapSize")}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={gapSize}
                    placeholder="0"
                    onChange={(event) => {
                      setGapSize(event.target.value);
                      setJustSaved(false);
                    }}
                    readOnly={locked}
                    aria-invalid={Boolean(error)}
                  />
                </label>
                <p className="arena-note">{t("weekly.gapScore")}</p>
              </>
            )}

            {error ? (
              <p className="arena-error" id={`${formId}-err`} role="alert">
                {t(error)}
              </p>
            ) : null}

            <button
              type="submit"
              className="arena-btn arena-btn--primary arena-btn--block"
              disabled={locked}
            >
              {existing ? t("weekly.update") : t("weekly.submit")}
            </button>
            {justSaved || existing ? (
              <p className="arena-saved" role="status">
                <span aria-hidden="true">{ICONS.check}</span>
                {t("weekly.submitted")}
              </p>
            ) : null}
          </form>

          {existing ? (
            <div className="arena-pending">
              <strong>{t("weekly.pending")}</strong>
              <p>{t("weekly.pendingBody")}</p>
            </div>
          ) : null}

          <div className="arena-rules">
            <h2 className="arena-rules__title">{t("weekly.rules")}</h2>
            <ol>
              <li>{t("weekly.rule.1")}</li>
              <li>{t("weekly.rule.2")}</li>
              <li>{t("weekly.rule.3")}</li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default WeeklyChallenge;
