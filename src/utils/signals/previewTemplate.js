import { formatNumber } from '@/utils/helpers/format';
import { formatBeirutDateTime } from '@/utils/helpers/date';

// The wire text leaves the app (Telegram, email), so it is always English, whatever the UI language.
const price = (value, decimals) => {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? formatNumber(num, decimals) : null;
};

/**
 * Deterministic publication text (requirements §07): exactly the entered levels, no generated wording.
 * "XAUUSD | BUY LIMIT | Entry: 2350.00 | SL: 2338.00 | TP1: 2368.00 | Published by: GoldDesk | Mon 7 Dec, 14:21 Beirut"
 * Expects the output of normalizeSignal(). Unset levels are omitted (no "Not set" noise while composing).
 */
export function buildSignalWireText(signal) {
  if (!signal) return '';
  const parts = [];
  if (signal.instrument) parts.push(signal.instrument);
  if (signal.orderTypeWire) parts.push(String(signal.orderTypeWire).toUpperCase());
  const entry = price(signal.entry, signal.decimals);
  const stop = price(signal.stopLoss, signal.decimals);
  if (entry != null) parts.push(`Entry: ${entry}`);
  if (stop != null) parts.push(`SL: ${stop}`);
  (signal.takeProfits || []).forEach((tp, index) => {
    const formatted = price(tp, signal.decimals);
    if (formatted != null) parts.push(`TP${index + 1}: ${formatted}`);
  });
  if (signal.publisher) parts.push(`Published by: ${signal.publisher}`);
  if (signal.publishedAt) parts.push(formatBeirutDateTime(signal.publishedAt, 'en'));
  return parts.join(' | ');
}
