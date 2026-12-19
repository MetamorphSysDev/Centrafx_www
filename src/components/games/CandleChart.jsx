import { useMemo } from 'react';
import { resolveCopy } from '@/utils/helpers/copy';
import { CHART_PAD, CHART_WIDTH, makeScale } from '@/components/games/chartScale';

const NO_PRICES = [];

/**
 * Optional props (Chart Sniper): `extraPrices` keeps off-range lines on screen, `height` sets the
 * viewBox height, `fit` shrinks bars so any count fits, `minSlots` reserves slots while candles
 * animate in, `interactive` disables browser touch panning, and `children(scale)` renders an
 * overlay layer on top of the candles.
 */
function CandleChart({
  candles = [],
  revealCandle = null,
  revealCandles = [],
  showNextSlot = true,
  levelPrice = null,
  extraPrices = NO_PRICES,
  height = 160,
  fit = false,
  minSlots = 0,
  interactive = false,
  ariaLabel = null,
  children = null,
}) {
  const layout = useMemo(() => {
    const bars = [...candles];
    if (revealCandle) bars.push(revealCandle);
    if (Array.isArray(revealCandles) && revealCandles.length) bars.push(...revealCandles);
    const hasReveal = Boolean(revealCandle) || (Array.isArray(revealCandles) && revealCandles.length > 0);
    const slotCount = Math.max(bars.length + (showNextSlot && !hasReveal ? 1 : 0), minSlots);
    if (!slotCount) return null;

    const level = levelPrice == null || levelPrice === '' ? NaN : Number(levelPrice);
    const scale = makeScale({
      prices: [
        ...bars.map((c) => c.high),
        ...bars.map((c) => c.low),
        ...(Number.isFinite(level) ? [level] : []),
        ...extraPrices,
      ],
      height,
    });
    if (!scale) return null;

    const width = CHART_WIDTH;
    const usable = width - CHART_PAD * 2;
    let gap = 2;
    let barWidth = Math.max(3, Math.min(12, usable / slotCount - gap));
    if (fit) {
      const slot = usable / slotCount;
      gap = Math.min(2, slot * 0.25);
      barWidth = Math.min(12, slot - gap);
    }
    const { y } = scale;

    const items = bars.map((c, index) => {
      const open = Number(c.open);
      const close = Number(c.close);
      const high = Number(c.high);
      const low = Number(c.low);
      const up = close >= open;
      const x = CHART_PAD + index * (barWidth + gap) + barWidth / 2;
      const bodyTop = y(Math.max(open, close));
      const bodyBottom = y(Math.min(open, close));
      const bodyHeight = Math.max(fit ? 1 : 2, bodyBottom - bodyTop);
      return {
        key: c.openAt || index,
        up,
        x,
        wickY1: y(high),
        wickY2: y(low),
        bodyY: bodyTop,
        bodyHeight,
        isReveal: hasReveal && index >= candles.length,
      };
    });

    const nextX = showNextSlot && !hasReveal
      ? CHART_PAD + bars.length * (barWidth + gap) + barWidth / 2
      : null;

    const levelY = Number.isFinite(level) ? y(level) : null;
    const revealX = hasReveal && candles.length
      ? CHART_PAD + candles.length * (barWidth + gap) - gap / 2
      : null;

    return { width, height, barWidth, items, nextX, levelY, scale, revealX };
  }, [candles, revealCandle, revealCandles, showNextSlot, levelPrice, extraPrices, height, fit, minSlots]);

  if (!layout) {
    return <div className="candle-chart candle-chart--empty" />;
  }

  const quarter = layout.height / 4;

  return (
    <svg
      className={`candle-chart${interactive ? ' candle-chart--interactive' : ''}`}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      role="img"
      aria-label={ariaLabel || resolveCopy('games.titles.candlePrediction')}
    >
      <g className="candle-chart__grid" strokeWidth="1">
        <line x1="0" y1={quarter} x2={layout.width} y2={quarter} />
        <line x1="0" y1={quarter * 2} x2={layout.width} y2={quarter * 2} />
        <line x1="0" y1={quarter * 3} x2={layout.width} y2={quarter * 3} />
      </g>
      {layout.levelY != null ? (
        <line
          className="candle-chart__level"
          x1="0"
          y1={layout.levelY}
          x2={layout.width}
          y2={layout.levelY}
        />
      ) : null}
      {children && layout.revealX != null ? (
        <line
          className="candle-chart__divider"
          x1={layout.revealX}
          y1="0"
          x2={layout.revealX}
          y2={layout.height}
        />
      ) : null}
      {layout.items.map((bar) => (
        <g
          key={bar.key}
          className={`cd ${bar.up ? 'cd--up' : 'cd--dn'}${bar.isReveal ? ' cd--reveal' : ''}`}
        >
          <line x1={bar.x} y1={bar.wickY1} x2={bar.x} y2={bar.wickY2} />
          <rect
            x={bar.x - layout.barWidth / 2}
            y={bar.bodyY}
            width={layout.barWidth}
            height={bar.bodyHeight}
          />
        </g>
      ))}
      {layout.nextX != null ? (
        <g className="cd cd--next">
          <rect
            x={layout.nextX - layout.barWidth / 2}
            y={layout.height * 0.3}
            width={layout.barWidth}
            height={layout.height * 0.4}
            rx="2"
          />
          <text x={layout.nextX} y={layout.height * 0.525} textAnchor="middle">
            ?
          </text>
        </g>
      ) : null}
      {typeof children === 'function' ? children(layout.scale) : null}
    </svg>
  );
}

export default CandleChart;
