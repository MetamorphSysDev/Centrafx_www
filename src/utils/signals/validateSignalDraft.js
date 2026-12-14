const BUY_TYPES = new Set(['buy', 'buy_limit', 'buy_stop']);

const toPrice = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  if (!trimmed || /[eExX]/.test(trimmed)) return NaN;
  const num = Number(trimmed);
  return Number.isFinite(num) && num > 0 ? num : NaN;
};

/**
 * Mirrors the API's level rules so the desk can explain problems inline.
 * Returns { errors: { field: copyKey }, payload } — payload is null while errors exist.
 * Take-profits must be contiguous: TP3 requires TP2.
 */
export function validateSignalDraft(draft) {
  const errors = {};
  const prices = {
    entry: toPrice(draft.entry),
    stopLoss: toPrice(draft.stopLoss),
    tp1: toPrice(draft.tp1),
    tp2: toPrice(draft.tp2),
    tp3: toPrice(draft.tp3),
  };

  if (!draft.instrument) errors.instrument = 'signalsDesk.error.instrument';
  if (!draft.orderType) errors.orderType = 'signalsDesk.error.orderType';
  ['entry', 'stopLoss', 'tp1'].forEach((field) => {
    if (prices[field] === null) errors[field] = 'signalsDesk.error.required';
  });
  Object.entries(prices).forEach(([field, value]) => {
    if (Number.isNaN(value)) errors[field] = 'signalsDesk.error.number';
  });

  if (prices.tp3 && !prices.tp2 && !errors.tp2 && !Number.isNaN(prices.tp3)) {
    errors.tp2 = 'signalsDesk.error.tpContiguous';
  }

  const isBuy = BUY_TYPES.has(draft.orderType);
  const { entry, stopLoss } = prices;
  if (!errors.entry && !errors.stopLoss && entry && stopLoss && (isBuy ? stopLoss >= entry : stopLoss <= entry)) {
    errors.stopLoss = isBuy ? 'signalsDesk.error.slBuy' : 'signalsDesk.error.slSell';
  }
  ['tp1', 'tp2', 'tp3'].forEach((field) => {
    const tp = prices[field];
    if (!errors[field] && entry && tp && (isBuy ? tp <= entry : tp >= entry)) {
      errors[field] = isBuy ? 'signalsDesk.error.tpBuy' : 'signalsDesk.error.tpSell';
    }
  });

  let expiryAt = null;
  if (draft.expiryAt?.trim()) {
    const expiry = new Date(draft.expiryAt);
    if (Number.isNaN(expiry.getTime())) {
      errors.expiryAt = 'signalsDesk.error.expiry';
    } else {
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
