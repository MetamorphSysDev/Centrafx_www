/**
 * Chart Sniper trade math. Validation mirrors Centrafx_api chartSniperHelper.validateTradeLevels;
 * the server stays the source of truth.
 */

export const TRADE_FIELDS = ['entry', 'stopLoss', 'takeProfit'];

export function tickFor(precision) {
  return 10 ** -Number(precision || 0);
}

export function roundPrice(value, precision) {
  const factor = 10 ** Number(precision || 0);
  return Math.round(Number(value) * factor) / factor;
}

export function formatPrice(value, precision) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(Number(precision || 0)) : '';
}

export function toPips(distance, pipSize) {
  const size = Number(pipSize);
  if (!Number.isFinite(size) || size <= 0) return null;
  return Math.round((Math.abs(distance) / size) * 10) / 10;
}

export function parseLevels(draft) {
  const out = {};
  TRADE_FIELDS.forEach((field) => {
    const raw = draft?.[field];
    const n = raw === '' || raw == null ? NaN : Number(raw);
    out[field] = Number.isFinite(n) ? n : null;
  });
  return out;
}

export function tradeMetrics(levels, pipSize) {
  const { entry, stopLoss, takeProfit } = levels;
  if (entry == null || stopLoss == null || takeProfit == null) return null;
  const risk = Math.abs(entry - stopLoss);
  const reward = Math.abs(takeProfit - entry);
  return {
    riskPips: toPips(risk, pipSize),
    rewardPips: toPips(reward, pipSize),
    rr: risk > 0 ? Math.round((reward / risk) * 100) / 100 : null,
  };
}

/** Entry = P0, SL and TP one step away; step = max(ATR, minStopDistance) on the tick grid. */
export function defaultLevels({ side, currentPrice, atr, limits, precision }) {
  const tick = tickFor(precision);
  const raw = Math.max(Number(atr) || 0, Number(limits?.minStopDistance) || 0, tick);
  const capped = Math.min(raw, Number(limits?.maxLevelDistance) || raw);
  const step = Math.ceil(capped / tick - 1e-9) * tick;
  const entry = roundPrice(currentPrice, precision);
  const dir = side === 'buy' ? 1 : -1;
  return {
    entry,
    stopLoss: roundPrice(entry - dir * step, precision),
    takeProfit: roundPrice(entry + dir * step, precision),
  };
}

/** Allowed [low, high] for one level, given the other two, the side and the public limits. */
export function levelBounds({ field, side, levels, currentPrice, limits }) {
  const minStop = Number(limits.minStopDistance);
  const maxLevel = Number(limits.maxLevelDistance);
  const maxEntry = Number(limits.maxEntryDistance);
  const { entry, stopLoss, takeProfit } = levels;
  const isBuy = side === 'buy';

  if (field === 'stopLoss') {
    return isBuy ? [entry - maxLevel, entry - minStop] : [entry + minStop, entry + maxLevel];
  }
  if (field === 'takeProfit') {
    return isBuy ? [entry + minStop, entry + maxLevel] : [entry - maxLevel, entry - minStop];
  }
  const below = isBuy ? stopLoss : takeProfit;
  const above = isBuy ? takeProfit : stopLoss;
  return [
    Math.max(currentPrice - maxEntry, below + minStop, above - maxLevel),
    Math.min(currentPrice + maxEntry, above - minStop, below + maxLevel),
  ];
}

/** Snap to the tick grid and clamp inside levelBounds; returns the previous value when no room. */
export function clampLevel({ field, price, side, levels, currentPrice, limits, precision }) {
  const tick = tickFor(precision);
  const [lo, hi] = levelBounds({ field, side, levels, currentPrice, limits });
  const low = Math.ceil(lo / tick - 1e-9) * tick;
  const high = Math.floor(hi / tick + 1e-9) * tick;
  if (low > high + tick / 2) return levels[field];
  const snapped = Math.round(Number(price) / tick) * tick;
  return roundPrice(Math.min(high, Math.max(low, snapped)), precision);
}

/** Same checks and order as the server. Returns { field, messageKey } or null. */
export function validateTrade({ side, levels, currentPrice, limits, precision }) {
  if (side !== 'buy' && side !== 'sell') return { field: 'side', messageKey: 'games.sniper.err.side' };
  for (const field of TRADE_FIELDS) {
    if (levels[field] == null || levels[field] <= 0) {
      return { field, messageKey: 'games.sniper.err.number' };
    }
  }
  const entry = roundPrice(levels.entry, precision);
  const stopLoss = roundPrice(levels.stopLoss, precision);
  const takeProfit = roundPrice(levels.takeProfit, precision);
  if (side === 'buy') {
    if (!(stopLoss < entry)) return { field: 'stopLoss', messageKey: 'games.sniper.err.buySl' };
    if (!(entry < takeProfit)) return { field: 'takeProfit', messageKey: 'games.sniper.err.buyTp' };
  } else {
    if (!(takeProfit < entry)) return { field: 'takeProfit', messageKey: 'games.sniper.err.sellTp' };
    if (!(entry < stopLoss)) return { field: 'stopLoss', messageKey: 'games.sniper.err.sellSl' };
  }
  const eps = 10 ** -(Number(precision) + 4);
  const risk = Math.abs(entry - stopLoss);
  const reward = Math.abs(takeProfit - entry);
  if (risk + eps < limits.minStopDistance) return { field: 'stopLoss', messageKey: 'games.sniper.err.slClose' };
  if (reward + eps < limits.minStopDistance) return { field: 'takeProfit', messageKey: 'games.sniper.err.tpClose' };
  if (Math.abs(entry - currentPrice) > limits.maxEntryDistance + eps) {
    return { field: 'entry', messageKey: 'games.sniper.err.entryFar' };
  }
  if (risk > limits.maxLevelDistance + eps) return { field: 'stopLoss', messageKey: 'games.sniper.err.slFar' };
  if (reward > limits.maxLevelDistance + eps) return { field: 'takeProfit', messageKey: 'games.sniper.err.tpFar' };
  return null;
}
