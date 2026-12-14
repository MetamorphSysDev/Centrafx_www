const BUY_TYPES = new Set(['buy', 'buy_limit', 'buy_stop', 'market_buy', 'limit_buy', 'stop_buy']);

export const toPrice = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  if (!trimmed || /[eExX]/.test(trimmed)) return NaN;
  const num = Number(trimmed);
  return Number.isFinite(num) && num > 0 ? num : NaN;
};

/**
 * Shared stop/TP direction + contiguous rules for publish and lifecycle moves.
 * Returns a map of field → copy key (empty when valid).
 */
export function validateSignalLevels({
  orderType,
  entry,
  stopLoss,
  tp1,
  tp2,
  tp3,
  requireStopLoss = false,
  requireTp1 = false,
}) {
  const errors = {};
  const prices = {
    entry: toPrice(entry),
    stopLoss: toPrice(stopLoss),
    tp1: toPrice(tp1),
    tp2: toPrice(tp2),
    tp3: toPrice(tp3),
  };

  if (requireStopLoss && prices.stopLoss === null) errors.stopLoss = 'signalsDesk.error.required';
  if (requireTp1 && prices.tp1 === null) errors.tp1 = 'signalsDesk.error.required';

  Object.entries(prices).forEach(([field, value]) => {
    if (value === null) return;
    if (Number.isNaN(value)) errors[field] = 'signalsDesk.error.number';
  });

  if (prices.tp3 && !prices.tp2 && !errors.tp2 && !Number.isNaN(prices.tp3)) {
    errors.tp2 = 'signalsDesk.error.tpContiguous';
  }

  const isBuy = BUY_TYPES.has(String(orderType || '').toLowerCase());
  const { entry: entryPrice, stopLoss: sl } = prices;
  if (!errors.entry && !errors.stopLoss && entryPrice && sl && (isBuy ? sl >= entryPrice : sl <= entryPrice)) {
    errors.stopLoss = isBuy ? 'signalsDesk.error.slBuy' : 'signalsDesk.error.slSell';
  }
  ['tp1', 'tp2', 'tp3'].forEach((field) => {
    const tp = prices[field];
    if (!errors[field] && entryPrice && tp && (isBuy ? tp <= entryPrice : tp >= entryPrice)) {
      errors[field] = isBuy ? 'signalsDesk.error.tpBuy' : 'signalsDesk.error.tpSell';
    }
  });

  return { errors, prices };
}

/**
 * Mirrors the API's level rules so the desk can explain problems inline.
 * Returns { errors: { field: copyKey }, payload } — payload is null while errors exist.
 * Take-profits must be contiguous: TP3 requires TP2.
 */
export function validateSignalDraft(draft) {
  const errors = {};

  if (!draft.instrument) errors.instrument = 'signalsDesk.error.instrument';
  if (!draft.orderType) errors.orderType = 'signalsDesk.error.orderType';

  const { errors: levelErrors, prices } = validateSignalLevels({
    orderType: draft.orderType,
    entry: draft.entry,
    stopLoss: draft.stopLoss,
    tp1: draft.tp1,
    tp2: draft.tp2,
    tp3: draft.tp3,
    requireStopLoss: true,
    requireTp1: true,
  });

  if (prices.entry === null) errors.entry = 'signalsDesk.error.required';
  if (Number.isNaN(prices.entry)) errors.entry = 'signalsDesk.error.number';

  Object.assign(errors, levelErrors);

  let expiryAt = null;
  if (draft.expiryAt?.trim()) {
    const expiry = new Date(draft.expiryAt);
    if (Number.isNaN(expiry.getTime())) {
      errors.expiryAt = 'signalsDesk.error.expiry';
    } else if (expiry.getTime() <= Date.now()) {
      errors.expiryAt = 'signalsDesk.error.expiryPast';
    } else {
      // datetime-local is interpreted as the browser's local zone, then stored as UTC ISO.
      expiryAt = expiry.toISOString();
    }
  }

  if (Object.keys(errors).length) return { errors, payload: null };

  return {
    errors,
    payload: {
      instrument: draft.instrument,
      order_type: draft.orderType,
      entry_price: prices.entry,
      stop_loss: prices.stopLoss,
      take_profit: prices.tp1,
      ...(prices.tp2 ? { take_profit_2: prices.tp2 } : {}),
      ...(prices.tp3 ? { take_profit_3: prices.tp3 } : {}),
      ...(expiryAt ? { expiry_at: expiryAt } : {}),
      ...(draft.notes?.trim() ? { notes: draft.notes.trim() } : {}),
    },
  };
}
