import { useEffect, useState } from 'react';
import { nextFridayCutoff, readWeekly } from './engine';

/*
 * Arena banner settings. Admins set them on the Arena page; until the API stores them
 * they live in this browser. Shape mirrors what the server should return:
 *   { on, featured: 'auto'|'weekly'|'quest'|'monthly', image, cards: { weekly, monthly, boss } }
 */
const SETTINGS_KEY = 'tikker.arena.settings';
const STRIP_KEY = 'tikker.arena.stripHidden';
const EVENT = 'tikker:arena-settings';

export const DEFAULT_SETTINGS = Object.freeze({
  on: true,
  featured: 'auto',
  image: '',
  cards: Object.freeze({ weekly: true, monthly: true, boss: true }),
});
export const FEATURED_IDS = Object.freeze(['auto', 'weekly', 'quest', 'monthly']);

export function readArenaSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null') || {};
    return {
      ...DEFAULT_SETTINGS,
      ...raw,
      featured: FEATURED_IDS.includes(raw.featured) ? raw.featured : 'auto',
      cards: { ...DEFAULT_SETTINGS.cards, ...(raw.cards || {}) },
    };
  } catch {
    return { ...DEFAULT_SETTINGS, cards: { ...DEFAULT_SETTINGS.cards } };
  }
}

export function saveArenaSettings(next) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useArenaSettings() {
  const [settings, setSettings] = useState(readArenaSettings);
  useEffect(() => {
    const sync = () => setSettings(readArenaSettings());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return settings;
}

/** Only https images are shown. */
export function safeImage(url) {
  const v = String(url || '').trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(v) ? v : '';
}

/** Automatic: the Friday Close leads from Friday 00:00 Beirut (or the last 24h) until the cutoff, the monthly race otherwise. */
export function featuredEvent(settings, now = new Date()) {
  if (settings.featured !== 'auto') return settings.featured;
  const cutoff = nextFridayCutoff(now);
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Beirut', weekday: 'short' }).format(now);
  return weekday === 'Fri' || cutoff - now <= 24 * 3600 * 1000 ? 'weekly' : 'monthly';
}

/** { d, h, m } until the next Friday Close cutoff. */
export function timeToCutoff(now = new Date()) {
  const ms = Math.max(0, nextFridayCutoff(now) - now);
  const total = Math.floor(ms / 60000);
  return { d: Math.floor(total / 1440), h: Math.floor((total % 1440) / 60), m: total % 60 };
}

/** This week's Friday Close entry, if any. */
export function currentWeeklyEntry(now = new Date()) {
  const opened = nextFridayCutoff(now).getTime() - 7 * 24 * 3600 * 1000;
  return (
    Object.values(readWeekly()).find((e) => e && e.mode === 'friday' && (e.editedAt || e.at || 0) > opened) || null
  );
}

/** First day of next month, for "points reset on …". */
export function nextMonthStart(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth() + 1, 1, 12);
}

/** The strip is hidden until the next cutoff once someone closes it. */
export function stripHidden() {
  try {
    return localStorage.getItem(STRIP_KEY) === String(nextFridayCutoff().getTime());
  } catch {
    return false;
  }
}

export function hideStrip() {
  try {
    localStorage.setItem(STRIP_KEY, String(nextFridayCutoff().getTime()));
  } catch {
    /* storage unavailable */
  }
}

/** The dedicated Arena chat group: a room the server marks as arena, or one named Arena. */
export function isArenaRoom(room) {
  if (!room) return false;
  return room.roomType === 'arena' || /^(arena|الساحة|ساحة التداول)$/i.test(String(room.name || '').trim());
}

/** Example cards for the admin preview; real ones arrive as chat messages with metadata.arenaCard. */
export const SAMPLE_CARDS = Object.freeze([
  {
    type: 'weekly',
    symbol: 'XAUUSD',
    close: '2,571.40',
    winners: [
      { name: 'goldhunter', value: '2,571.25', pts: 50 },
      { name: 'maya.trades', value: '2,572.10', pts: 30 },
      { name: 'pipwizard', value: '2,569.80', pts: 20 },
    ],
  },
  {
    type: 'monthly',
    month: '2026-11',
    winners: [
      { name: 'maya.trades', pts: 412.5 },
      { name: 'goldhunter', pts: 388 },
      { name: 'nightowl_fx', pts: 351.5 },
    ],
  },
  { type: 'boss', name: 'pipwizard', pct: 3.12, time: '3:41' },
]);
