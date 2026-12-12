import { getLocale, intlLocale } from '@/i18n/locale';
import { resolveCopy } from '@/utils/helpers/copy';

export const BEIRUT_TZ = 'Asia/Beirut';

// Formatters are cached per language. Arabic keeps Western digits (ar-LB-u-nu-latn).
const cache = new Map();
function fmt(kind, locale = getLocale()) {
  const id = `${kind}:${locale}`;
  if (!cache.has(id)) {
    const tag = intlLocale(locale);
    const options =
      kind === 'time'
        ? { timeZone: BEIRUT_TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
        : { timeZone: BEIRUT_TZ, weekday: 'short', day: 'numeric', month: 'short' };
    cache.set(id, new Intl.DateTimeFormat(tag, options));
  }
  return cache.get(id);
}

// Fixed English formatter for arithmetic (never shown).
const beirutClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: BEIRUT_TZ,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function toValidDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "16:30" in Asia/Beirut (DST-aware via the IANA zone, never a fixed offset). */
export function formatBeirutTime(value) {
  const d = toValidDate(value);
  return d ? fmt('time').format(d) : '—';
}

/**
 * "Mon 7 Dec, 16:30 Beirut" / "الاثنين 7 كانون الأول، 16:30 بيروت".
 * Pass locale 'en' for text that leaves the app (Telegram/email wire text).
 */
export function formatBeirutDateTime(value, locale = getLocale()) {
  const d = toValidDate(value);
  if (!d) return '—';
  const zone = locale === 'en' ? 'Beirut' : resolveCopy('common.beirut');
  const sep = locale === 'ar' ? '، ' : ', ';
  return `${fmt('day', locale).format(d)}${sep}${fmt('time', locale).format(d)} ${zone}`;
}

/** "2026-12-07": a sortable Beirut calendar-day key. */
export function beirutDayKey(value) {
  const d = toValidDate(value);
  return d ? d.toLocaleDateString('en-CA', { timeZone: BEIRUT_TZ }) : '';
}

/** "Mon 7 Dec" */
export function formatBeirutDay(value) {
  const d = toValidDate(value);
  return d ? fmt('day').format(d) : '—';
}

/** Minutes since local midnight in Beirut, 0–1439. */
export function beirutMinutesOfDay(value = new Date()) {
  const d = toValidDate(value);
  if (!d) return null;
  const [hours, minutes] = beirutClock.format(d).split(':').map(Number);
  return hours * 60 + minutes;
}

/** Midnight in Beirut on the day of `value`, as an ISO string (Beirut's offset is whole hours). */
export function startOfBeirutDayIso(value = new Date()) {
  const d = toValidDate(value) || new Date();
  const elapsedMs = ((beirutMinutesOfDay(d) ?? 0) * 60 + d.getUTCSeconds()) * 1000 + d.getUTCMilliseconds();
  return new Date(d.getTime() - elapsedMs).toISOString();
}

/** True when both instants fall on the same Beirut calendar day. */
export function isSameBeirutDay(a, b = new Date()) {
  const da = toValidDate(a);
  const db = toValidDate(b);
  if (!da || !db) return false;
  const key = (d) => d.toLocaleDateString('en-CA', { timeZone: BEIRUT_TZ });
  return key(da) === key(db);
}

export function formatDateTime(value) {
  return formatBeirutDateTime(value);
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  // Same style as the rest of the app ("16 Dec 2026"), not the locale's numeric 16/12/2026.
  return d.toLocaleDateString(intlLocale(), { timeZone: BEIRUT_TZ, day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatCountdown(target) {
  const end = new Date(target).getTime();
  if (!Number.isFinite(end)) return '—';
  const diff = Math.max(0, end - Date.now());
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${resolveCopy('time.days', { n: days })} ${pad(hours % 24)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function formatRelativeTime(value) {
  if (!value) return '—';
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return '—';
  const diff = Math.max(0, Date.now() - then);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return resolveCopy('time.now');
  if (minutes < 60) return resolveCopy('time.minutes', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return resolveCopy('time.hours', { n: hours });
  const days = Math.floor(hours / 24);
  if (days === 1) return resolveCopy('time.yesterday');
  if (days < 7) return resolveCopy('time.daysAgo', { n: days });
  return new Date(value).toLocaleDateString(intlLocale(), { timeZone: BEIRUT_TZ });
}