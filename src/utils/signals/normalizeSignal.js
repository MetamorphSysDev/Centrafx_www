import { resolveCopy } from '@/utils/helpers/copy';

const BUY_ORDER_TYPES = new Set(['buy', 'buy_limit', 'buy_stop', 'market_buy', 'limit_buy', 'stop_buy']);

/** Canonical order-type id → English wire label (also the copy key suffix: order.<canonical>). */
const ORDER_TYPE_LABELS = {
  buy: 'Buy',
  sell: 'Sell',
  market_buy: 'Buy',
  market_sell: 'Sell',
  buy_limit: 'Buy Limit',
  limit_buy: 'Buy Limit',
  sell_limit: 'Sell Limit',
  limit_sell: 'Sell Limit',
  buy_stop: 'Buy Stop',
  stop_buy: 'Buy Stop',
  sell_stop: 'Sell Stop',
  stop_sell: 'Sell Stop',
};

const CANONICAL_ORDER_TYPE = {
  market_buy: 'buy', market_sell: 'sell', limit_buy: 'buy_limit', limit_sell: 'sell_limit', stop_buy: 'buy_stop', stop_sell: 'sell_stop',
};

const LIVE_STATUSES = new Set(['active', 'pending', 'partially_closed']);

const INSTRUMENT_DECIMALS = { XAUUSD: 2, XAGUSD: 3, NAS100: 1, US30: 1, USOIL: 2, UKOIL: 2 };

/** "2,350.00" — grouped, fixed decimals per instrument; null when the level is missing. */
export function formatSignalPrice(value, decimals = 2) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

function sideOf(orderType) {
  if (!orderType) return 'neutral';
  return BUY_ORDER_TYPES.has(orderType) ? 'buy' : 'sell';
}

const toNumberOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

/**
 * Accepts the raw API row (snake_case) or the mapped Main payload (camelCase)
 * and returns one shape for presentation components.
 * `takeProfits` keeps fixed slots [TP1, TP2, TP3] with nulls so labels never shift.
 */
export function normalizeSignal(raw) {
  if (!raw) return null;
  const orderType = String(raw.orderType ?? raw.order_type ?? '').toLowerCase();
  const instrument = String(raw.instrument ?? raw.pair ?? '').toUpperCase();
  const source = Array.isArray(raw.takeProfits)
    ? raw.takeProfits
    : [raw.take_profit, raw.take_profit_2, raw.take_profit_3];
  const takeProfits = [0, 1, 2].map((index) => toNumberOrNull(source[index]));
  const statusRaw = raw.status;
  const status = statusRaw == null || statusRaw === ''
    ? 'pending'
    : String(statusRaw).toLowerCase();

  return {
    id: raw.id ?? raw.uuid,
    instrument,
    orderType,
    orderTypeLabel: ORDER_TYPE_LABELS[orderType]
      ? resolveCopy(`order.${CANONICAL_ORDER_TYPE[orderType] || orderType}`)
      : orderType.replace(/_/g, ' '),
    orderTypeWire: ORDER_TYPE_LABELS[orderType] || orderType.replace(/_/g, ' '),
    side: sideOf(orderType),
    status,
    isLive: LIVE_STATUSES.has(status),
    entry: toNumberOrNull(raw.entry ?? raw.entry_price),
    stopLoss: toNumberOrNull(raw.stopLoss ?? raw.stop_loss),
    takeProfits,
    remainingPortion: toNumberOrNull(raw.remainingPortion ?? raw.remaining_portion),
    publisher: raw.publisher ?? null,
    publishedAt: raw.publishedAt ?? raw.published_at ?? null,
    updatedAt: raw.updatedAt ?? raw.updated_at ?? null,
    expiryAt: raw.expiryAt ?? raw.expiry_at ?? null,
    decimals: INSTRUMENT_DECIMALS[instrument] ?? 2,
  };
}

/** Index of the last filled take-profit slot, or -1 when none are set. */
export function lastTakeProfitIndex(takeProfits) {
  if (!Array.isArray(takeProfits)) return -1;
  for (let i = takeProfits.length - 1; i >= 0; i -= 1) {
    if (takeProfits[i] !== null && takeProfits[i] !== undefined) return i;
  }
  return -1;
}
