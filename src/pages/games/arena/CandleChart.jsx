import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { t } from "./copy";

const AXIS_W = 68;
const PAD_TOP = 14;
const PAD_BOTTOM = 26;
const PAD_START = 6;

export function formatPrice(value, digits) {
  if (!Number.isFinite(value)) return "—";
  return value.toFixed(digits);
}

function niceTicks(min, max, count = 5) {
  const span = max - min || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm >= 5 ? 5 : norm >= 2 ? 2 : 1) * mag;
  const ticks = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step)
    ticks.push(v);
  return ticks;
}

function timeLabel(ts, mode) {
  const date = new Date(ts);
  if (mode === "week")
    return new Intl.DateTimeFormat("en-GB", {
      month: "short",
      timeZone: "UTC",
    }).format(date);
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Candlestick chart in SVG. Charts read left to right in both languages, so the frame is always LTR.
 * Levels with `draggable` render an HTML handle (focusable slider: drag, arrow keys, Page keys).
 */
function CandleChart({
  candles,
  digits = 2,
  symbol = "",
  height = 320,
  slots,
  levels = [],
  onLevelChange,
  hiddenSlot = false,
  revealFrom = null,
  timeMode = "intraday",
  domain,
  step,
  className,
  showLast = true,
}) {
  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const [width, setWidth] = useState(640);
  const [dragging, setDragging] = useState(null);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return undefined;
    const measure = () =>
      setWidth(Math.max(240, Math.round(node.getBoundingClientRect().width)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const totalSlots = Math.max(
    slots || 0,
    candles.length + (hiddenSlot ? 1 : 0) + 2,
  );
  const plotW = width - AXIS_W - PAD_START;
  const plotH = height - PAD_TOP - PAD_BOTTOM;
  const slotW = plotW / totalSlots;
  const bodyW = Math.max(2, Math.min(14, slotW * 0.62));

  const [min, max] = useMemo(() => {
    if (domain) return domain;
    const prices = candles.flatMap((c) => [c.h, c.l]);
    levels.forEach((l) => Number.isFinite(l.price) && prices.push(l.price));
    let lo = Math.min(...prices);
    let hi = Math.max(...prices);
    if (!Number.isFinite(lo)) {
      lo = 0;
      hi = 1;
    }
    const pad = (hi - lo || hi * 0.01 || 1) * 0.1;
    return [lo - pad, hi + pad];
  }, [candles, levels, domain]);

  const y = useCallback(
    (price) => PAD_TOP + ((max - price) / (max - min || 1)) * plotH,
    [max, min, plotH],
  );
  const priceAt = useCallback(
    (py) => max - ((py - PAD_TOP) / plotH) * (max - min),
    [max, min, plotH],
  );
  const x = (i) => PAD_START + i * slotW + slotW / 2;
  const snap = (v) => Math.round(v) + 0.5;

  const ticks = useMemo(
    () => niceTicks(min, max, height < 240 ? 4 : 6),
    [min, max, height],
  );
  const timeEvery = Math.max(
    1,
    Math.round(totalSlots / Math.max(3, Math.floor(plotW / 92))),
  );
  const last = candles[candles.length - 1];
  const levelStep = step || (max - min) / 200;

  // ---------- dragging ----------
  const onPointerMove = useCallback(
    (event) => {
      if (!dragging || !svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const py = Math.min(
        Math.max(event.clientY - rect.top, PAD_TOP),
        PAD_TOP + plotH,
      );
      onLevelChange?.(dragging, Number(priceAt(py).toFixed(digits)));
    },
    [dragging, onLevelChange, priceAt, plotH, digits],
  );

  useEffect(() => {
    if (!dragging) return undefined;
    const up = () => setDragging(null);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [dragging, onPointerMove]);

  const onHandleKey = (level, event) => {
    const big = levelStep * 10;
    const deltas = {
      ArrowUp: levelStep,
      ArrowDown: -levelStep,
      PageUp: big,
      PageDown: -big,
    };
    if (!(event.key in deltas)) return;
    event.preventDefault();
    onLevelChange?.(
      level.id,
      Number((level.price + deltas[event.key]).toFixed(digits)),
    );
  };

  const label = t("arena.chart.label", {
    symbol,
    n: candles.length,
    last: last ? formatPrice(last.c, digits) : "—",
  });

  return (
    <div
      ref={wrapRef}
      className={clsx("arena-chart", dragging && "is-dragging", className)}
      dir="ltr"
      style={{ height }}
    >
      <svg
        ref={svgRef}
        width={width}
        height={height}
        role="img"
        aria-label={label}
        className="arena-chart__svg"
      >
        {/* grid + price axis */}
        {ticks.map((v) => {
          const tagYs = levels
            .filter((l) => Number.isFinite(l.price))
            .map((l) => y(l.price));
          if (showLast && last) tagYs.push(y(last.c));
          const covered = tagYs.some((ty) => Math.abs(ty - y(v)) < 14);
          return (
            <g key={v}>
              <line
                className="arena-chart__grid"
                x1={PAD_START}
                x2={PAD_START + plotW}
                y1={snap(y(v))}
                y2={snap(y(v))}
              />
              {covered ||
              y(v) < PAD_TOP + 6 ||
              y(v) > PAD_TOP + plotH - 4 ? null : (
                <text
                  className="arena-chart__tick"
                  x={width - AXIS_W + 8}
                  y={y(v) + 4}
                >
                  {formatPrice(v, digits)}
                </text>
              )}
            </g>
          );
        })}
        <line
          className="arena-chart__axis"
          x1={snap(PAD_START + plotW)}
          x2={snap(PAD_START + plotW)}
          y1={PAD_TOP}
          y2={PAD_TOP + plotH}
        />

        {/* time axis */}
        {candles.map((c, i) =>
          i % timeEvery === 0 && x(i) > 18 && x(i) < plotW - 12 ? (
            <text
              key={`t${c.t}`}
              className="arena-chart__tick arena-chart__tick--time"
              x={x(i)}
              y={height - 8}
              textAnchor="middle"
            >
              {timeLabel(c.t, timeMode)}
            </text>
          ) : null,
        )}

        {/* candles */}
        {candles.map((c, i) => {
          const up = c.c >= c.o;
          const top = y(Math.max(c.o, c.c));
          const bottom = y(Math.min(c.o, c.c));
          const isNew = revealFrom != null && i >= revealFrom;
          return (
            <g
              key={`${c.t}-${i}`}
              className={clsx(
                "arena-candle",
                up ? "arena-candle--up" : "arena-candle--down",
                isNew && "arena-candle--new",
              )}
            >
              <line x1={snap(x(i))} x2={snap(x(i))} y1={y(c.h)} y2={y(c.l)} />
              <rect
                x={x(i) - bodyW / 2}
                y={top}
                width={bodyW}
                height={Math.max(1.5, bottom - top)}
                rx={1}
              />
            </g>
          );
        })}

        {/* hidden next candle */}
        {hiddenSlot && last ? (
          <g className="arena-chart__hidden" aria-hidden="true">
            <rect
              x={x(candles.length) - Math.max(bodyW, 14) / 2 - 3}
              y={y(last.c) - 26}
              width={Math.max(bodyW, 14) + 6}
              height={52}
              rx={4}
            />
            <text x={x(candles.length)} y={y(last.c) + 5} textAnchor="middle">
              ?
            </text>
          </g>
        ) : null}

        {/* levels */}
        {levels.map((level) =>
          Number.isFinite(level.price) ? (
            <g
              key={level.id}
              className={clsx("arena-level", `arena-level--${level.tone}`)}
            >
              <line
                x1={PAD_START}
                x2={PAD_START + plotW}
                y1={snap(y(level.price))}
                y2={snap(y(level.price))}
              />
              <rect
                className="arena-level__tag"
                x={width - AXIS_W + 2}
                y={y(level.price) - 10}
                width={AXIS_W - 4}
                height={20}
                rx={4}
              />
              <text
                className="arena-level__price"
                x={width - AXIS_W + 8}
                y={y(level.price) + 4}
              >
                {formatPrice(level.price, digits)}
              </text>
            </g>
          ) : null,
        )}

        {/* last price */}
        {showLast &&
        last &&
        !levels.some((l) => Math.abs(y(l.price) - y(last.c)) < 20) ? (
          <g className="arena-last">
            <rect
              x={width - AXIS_W + 2}
              y={y(last.c) - 10}
              width={AXIS_W - 4}
              height={20}
              rx={4}
            />
            <text x={width - AXIS_W + 8} y={y(last.c) + 4}>
              {formatPrice(last.c, digits)}
            </text>
          </g>
        ) : null}
      </svg>

      {/* level labels and drag handles (HTML for focus and touch) */}
      {levels.map((level) =>
        Number.isFinite(level.price) && level.label ? (
          level.draggable ? (
            <button
              key={level.id}
              type="button"
              role="slider"
              className={clsx(
                "arena-handle",
                `arena-handle--${level.tone}`,
                dragging === level.id && "is-active",
              )}
              style={{ top: y(level.price) }}
              aria-label={level.ariaLabel || level.label}
              aria-valuenow={Number(level.price.toFixed(digits))}
              aria-valuetext={formatPrice(level.price, digits)}
              aria-valuemin={Number(min.toFixed(digits))}
              aria-valuemax={Number(max.toFixed(digits))}
              onPointerDown={(event) => {
                event.preventDefault();
                event.currentTarget.focus();
                setDragging(level.id);
              }}
              onKeyDown={(event) => onHandleKey(level, event)}
            >
              <span className="arena-handle__grip" aria-hidden="true" />
              {level.label}
            </button>
          ) : (
            <span
              key={level.id}
              className={clsx(
                "arena-handle",
                "arena-handle--static",
                `arena-handle--${level.tone}`,
              )}
              style={{ top: y(level.price) }}
            >
              {level.label}
            </span>
          )
        ) : null,
      )}
    </div>
  );
}

export default CandleChart;
