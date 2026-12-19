export const CHART_WIDTH = 320;
export const CHART_PAD = 8;

/**
 * Price <-> SVG y mapping shared by CandleChart and overlay layers.
 * `prices` must include every value that has to stay on screen (candles and lines).
 */
export function makeScale({ prices, height }) {
  const finite = prices.map(Number).filter(Number.isFinite);
  if (!finite.length) return null;
  const max = Math.max(...finite);
  const min = Math.min(...finite);
  const pad = (max - min) * 0.08 || 1;
  const top = max + pad;
  const bottom = min - pad;
  const range = top - bottom || 1;
  const inner = height - CHART_PAD * 2;

  const y = (price) => CHART_PAD + ((top - Number(price)) / range) * inner;
  const yToPrice = (svgY) => top - ((Number(svgY) - CHART_PAD) / inner) * range;

  return { y, yToPrice, top, bottom, width: CHART_WIDTH, height };
}
