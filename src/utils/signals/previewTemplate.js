import { formatNumber } from '@/utils/helpers/format';
import { formatBeirutDateTime } from '@/utils/helpers/date';

// The wire text leaves the app (Telegram, email), so it is always English, whatever the UI language.
const notSet = () => 'Not set';
const price = (value, decimals) => (value === null || value === undefined ? notSet() : formatNumber(value, decimals));

/**
 * Deterministic publication text (requirements §07): exactly the entered levels, no generated wording.
 * "XAUUSD | BUY LIMIT | Entry: 2350.00 | SL: 2338.00 | TP1: 2368.00 | Published by: GoldDesk | Mon 7 Dec, 14:21 Beirut"
 * Expects the output of normalizeSignal(). Slot numbers follow TP1/TP2/TP3 even when a middle slot is empty.
 */
export function buildSignalWireText(signal) {
  if (!signal) return '';
  const parts = [
    signal.instrument || notSet(),
    signal.orderTypeWire ? String(signal.orderTypeWire).toUpperCase() : notSet(),
    `Entry: ${price(signal.entry, signal.decimals)}`,
    `SL: ${price(signal.stopLoss, signal.decimals)}`,
    ...(signal.takeProfits || []).flatMap((tp, index) =>
      tp === null || tp === undefined ? [] : [`TP${index + 1}: ${price(tp, signal.decimals)}`]
    ),
  ];
  if (signal.publisher) parts.push(`Published by: ${signal.publisher}`);
  if (signal.publishedAt) parts.push(formatBeirutDateTime(signal.publishedAt, 'en'));
  return parts.join(' | ');
}
