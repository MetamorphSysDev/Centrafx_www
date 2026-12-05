import { formatNumber } from '@/utils/helpers/format';

export function buildSignalPreview(form) {
  const pair = form.pair || 'EUR/USD';
  const direction = (form.direction || 'buy').toUpperCase();
  const entry = formatNumber(form.entry || 0);
  const sl = formatNumber(form.stopLoss || 0);
  const tp = formatNumber(form.takeProfit || 0);
  const notes = form.notes || '';

  return [
    `CentraFX Signal — ${pair}`,
    `Direction: ${direction}`,
    `Entry: ${entry}`,
    `Stop loss: ${sl}`,
    `Take profit: ${tp}`,
    notes ? `Notes: ${notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}