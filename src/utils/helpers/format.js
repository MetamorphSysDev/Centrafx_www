export function formatCurrency(value, currency = 'USD') {
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(num);
}

export function formatNumber(value, decimals = 2) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  return num.toFixed(decimals);
}

export function greetingTimeOfDay(date = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Beirut', hour: '2-digit', hourCycle: 'h23' }).format(date)
  );
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

/**
 * A summary without the headline repeated at its start. Feeds often send "Title. Title continued…";
 * returns null when nothing is left beyond the headline.
 */
export function summaryWithoutTitle(title, summary) {
  const text = String(summary || '').trim();
  const head = String(title || '').trim();
  if (!text) return null;
  if (!head) return text;
  if (text === head) return null;
  if (text.toLowerCase().startsWith(head.toLowerCase())) {
    const rest = text.slice(head.length).replace(/^[\s.,:;—–-]+/, '').trim();
    return rest || null;
  }
  return text;
}
