import { formatSignalPrice } from '@/utils/signals/normalizeSignal';

const LEVEL_KEYS = {
  stop_loss: 'signals.level.stopLoss',
  take_profit: 'tk.level.tp1',
  take_profit_2: 'tk.level.tp2',
  take_profit_3: 'tk.level.tp3',
  entry_price: 'signals.entry',
};

const ACTION_KEYS = {
  move_sl: 'tk.update.moveSl',
  move_tp: 'tk.update.moveTp',
  activate: 'tk.update.activate',
  close_half: 'tk.update.closeHalf',
  close_full: 'tk.update.closeFull',
  cancel: 'tk.update.cancel',
  tp_reached: 'tk.update.tpReached',
  sl_reached: 'tk.update.slReached',
};

/** Turns a signal_updates row into { titleKey, from, to, message, at } for display. */
export function describeUpdate(update, decimals = 2) {
  if (!update) return null;
  const meta = update.metadata || {};
  const action = meta.action;
  const fromObj = meta.from || {};
  const toObj = meta.to || {};
  const levelKey = Object.keys(toObj).find((key) => LEVEL_KEYS[key]);
  return {
    id: update.uuid || update.id,
    action: action || 'note',
    titleKey: ACTION_KEYS[action] || 'tk.update.note',
    levelKey: levelKey ? LEVEL_KEYS[levelKey] : null,
    from: levelKey ? formatSignalPrice(fromObj[levelKey], decimals) : null,
    to: levelKey ? formatSignalPrice(toObj[levelKey], decimals) : null,
    remaining: meta.remaining_after ?? null,
    message: action ? null : update.message,
    at: update.created_at || update.createdAt,
  };
}
