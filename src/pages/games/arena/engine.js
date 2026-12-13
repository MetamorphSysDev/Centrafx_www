/**
 * Trading Games Arena · practice engine (rule version v1).
 *
 * One shared engine for five games. Each game module defines its scenario, validation and scoring;
 * the engine owns difficulty, points, history and Quest progress.
 *
 * This runs in the browser so the design can be played end to end. The spec asks the server to own
 * scenarios, hidden candles, timestamps and point awards; every function here has the shape that API
 * would return, so it can be swapped for API calls without touching the screens.
 */

export const RULE_VERSION = 'v1';

export const GAME_IDS = Object.freeze(['sniper', 'candle', 'trap', 'weekly', 'quest']);

/** Spec: Easy ±5, Hard ±7.5, Brutal ±10. Draws (doji, unfilled setup, invalid replay) score 0. A missed countdown is a loss. */
export const DIFFICULTIES = Object.freeze({
  easy: { id: 'easy', win: 5, loss: -5, candleSeconds: 15, trapSeconds: 20, context: 40, vol: 0.8 },
  hard: { id: 'hard', win: 7.5, loss: -7.5, candleSeconds: 10, trapSeconds: 14, context: 28, vol: 1 },
  brutal: { id: 'brutal', win: 10, loss: -10, candleSeconds: 6, trapSeconds: 9, context: 16, vol: 1.25 },
});
export const DIFFICULTY_IDS = Object.freeze(['easy', 'hard', 'brutal']);

/** The monthly balance never goes below zero (open decision in the spec; this is the proposal). */
export const BALANCE_FLOOR = 0;
export const ROUNDS_PER_SESSION = 5;

// ---------- daily attempts (clients only; the server must enforce this too) ----------
export const DAILY_LIMITS = Object.freeze({ sniper: 5, candle: 5, trap: 5, boss: 3 });
const ATTEMPTS_KEY = 'tikker.arena.attempts';

/** Calendar day in Beirut, e.g. 2026-12-11. Attempts reset at Beirut midnight. */
export function beirutDay(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

function readAttempts() {
  try {
    const raw = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || 'null');
    if (raw && raw.day === beirutDay()) return raw;
  } catch {
    /* fall through */
  }
  return { day: beirutDay(), used: {} };
}

export function attemptsLeft(game) {
  const limit = DAILY_LIMITS[game];
  if (limit == null) return Infinity;
  return Math.max(0, limit - (readAttempts().used[game] || 0));
}

export function spendAttempt(game) {
  if (DAILY_LIMITS[game] == null) return;
  const all = readAttempts();
  all.used[game] = (all.used[game] || 0) + 1;
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
}

/** Minutes until the next Beirut midnight. */
export function minutesToReset(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Beirut', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const h = Number(parts.find((x) => x.type === 'hour').value);
  const m = Number(parts.find((x) => x.type === 'minute').value);
  return 24 * 60 - (h * 60 + m);
}

export const INSTRUMENTS = Object.freeze([
  { symbol: 'EURUSD', digits: 5, pip: 0.0001, base: 1.0846, step: 0.00042 },
  { symbol: 'GBPUSD', digits: 5, pip: 0.0001, base: 1.2718, step: 0.00055 },
  { symbol: 'XAUUSD', digits: 2, pip: 0.1, base: 2641.5, step: 2.6 },
  { symbol: 'US500', digits: 1, pip: 0.1, base: 6052.4, step: 4.8 },
  { symbol: 'NAS100', digits: 1, pip: 0.1, base: 21480.0, step: 22 },
  { symbol: 'USOIL', digits: 2, pip: 0.01, base: 71.35, step: 0.18 },
]);

// ---------- seeded randomness (versioned scenarios reproduce exactly from their seed) ----------
export function rngFrom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RECENT_KEY = 'tikker.arena.recent';
/** Picks a seed this player has not seen recently for this game (avoid repetition where possible). */
export function freshSeed(gameId) {
  let all = {};
  try {
    all = JSON.parse(localStorage.getItem(RECENT_KEY) || '{}') || {};
  } catch {
    all = {};
  }
  const recent = all[gameId] || [];
  let seed = 0;
  for (let i = 0; i < 20; i += 1) {
    seed = Math.floor(Math.random() * 2 ** 31);
    if (!recent.includes(seed)) break;
  }
  try {
    all[gameId] = [seed, ...recent].slice(0, 40);
    localStorage.setItem(RECENT_KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable: repetition is possible but harmless */
  }
  return seed;
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** A random-walk candle series. `drift` is in steps per candle. */
export function makeCandles(rng, { start, step, n, drift = 0, startTime = Date.UTC(2026, 11, 8, 8, 0), minutes = 15 }) {
  const candles = [];
  let price = start;
  for (let i = 0; i < n; i += 1) {
    const o = price;
    const move = (rng() - 0.5 + drift) * step * 2.2;
    const c = o + move;
    candles.push({
      t: startTime + i * minutes * 60000,
      o,
      c,
      h: Math.max(o, c) + rng() * step * 0.9,
      l: Math.min(o, c) - rng() * step * 0.9,
    });
    price = c;
  }
  return candles;
}

function continueFrom(candles, rng, opts) {
  const last = candles[candles.length - 1];
  const minutes = opts.minutes || 15;
  return makeCandles(rng, { ...opts, start: last.c, startTime: last.t + minutes * 60000 });
}

export function atr(candles, len = 14) {
  const slice = candles.slice(-len);
  if (!slice.length) return 0;
  return slice.reduce((sum, c) => sum + (c.h - c.l), 0) / slice.length;
}

// ---------- Candle Prediction ----------
/** The hidden candle stays out of `visible` until the answer locks (server-side in production). */
export function candleScenario(difficulty, seed = freshSeed('candle')) {
  const d = DIFFICULTIES[difficulty];
  const rng = rngFrom(seed);
  const inst = pick(rng, INSTRUMENTS);
  const drift = (rng() - 0.5) * 0.35;
  const candles = makeCandles(rng, { start: inst.base, step: inst.step * d.vol, n: d.context + 1, drift });
  const hidden = candles.pop();
  const range = hidden.h - hidden.l || inst.step;
  const doji = Math.abs(hidden.c - hidden.o) < range * 0.08;
  return {
    id: `candle-${difficulty}-${seed}`,
    rule: RULE_VERSION,
    instrument: inst,
    visible: candles,
    seconds: d.candleSeconds,
    hidden,
    answer: doji ? 'doji' : hidden.c > hidden.o ? 'bullish' : 'bearish',
  };
}

export function scoreCandle(scenario, choice, difficulty) {
  const d = DIFFICULTIES[difficulty];
  if (choice == null) return { outcome: 'timeout', points: d.loss, reason: 'timeout' };
  if (scenario.answer === 'doji') return { outcome: 'draw', points: 0, reason: 'doji' };
  const win = choice === scenario.answer;
  return { outcome: win ? 'win' : 'loss', points: win ? d.win : d.loss, reason: win ? 'right' : 'wrong' };
}

// ---------- Market Trap ----------
/**
 * Lookahead window: 12 candles after the break. Real = at least 9 of 12 closes stay beyond the level
 * and the last close is more than 0.5 ATR past it. Fake = the last close sits at least 0.5 ATR back on
 * the other side. Anything else is an invalid scenario and scores 0. The answer exists before the round starts.
 */
export const TRAP_LOOKAHEAD = 12;
export function trapScenario(difficulty, seed = freshSeed('trap')) {
  const d = DIFFICULTIES[difficulty];
  const rng = rngFrom(seed);
  const inst = pick(rng, INSTRUMENTS);
  const up = rng() > 0.5;
  const real = rng() > 0.5;
  const step = inst.step * d.vol;
  const dir = up ? 1 : -1;
  const approach = makeCandles(rng, { start: inst.base, step, n: 14, drift: 0.32 * dir });
  const level = approach[approach.length - 1].c + dir * step * 1.6;
  const chop = [];
  let last = approach[approach.length - 1];
  for (let i = 0; i < Math.max(8, d.context - 22); i += 1) {
    const target = level - dir * step * (0.6 + rng() * 1.8);
    const o = last.c;
    const c = o + (target - o) * 0.55 + (rng() - 0.5) * step;
    let h = Math.max(o, c) + rng() * step * 0.7;
    let l = Math.min(o, c) - rng() * step * 0.7;
    if (up) h = Math.min(h, level - step * 0.05);
    else l = Math.max(l, level + step * 0.05);
    last = { t: last.t + 900000, o, c, h: Math.max(h, o, c), l: Math.min(l, o, c) };
    chop.push(last);
  }
  const brk = makeCandles(rng, { start: last.c, step, n: 3, drift: 0.55 * dir, startTime: last.t + 900000 });
  const b = brk[brk.length - 1];
  if ((b.c - level) * dir <= 0) {
    b.c = level + dir * step * 0.5;
    b.h = Math.max(b.h, b.c, b.o);
    b.l = Math.min(b.l, b.c, b.o);
  }
  const visible = [...approach, ...chop, ...brk];
  const after = continueFrom(visible, rng, { step, n: TRAP_LOOKAHEAD, drift: (real ? 0.42 : -0.6) * dir });
  const a = atr(visible);
  const closesBeyond = after.filter((c) => (c.c - level) * dir > 0).length;
  const end = after[after.length - 1].c;
  let answer = 'invalid';
  if (closesBeyond >= 9 && (end - level) * dir > a * 0.5) answer = 'real';
  else if ((end - level) * dir < -a * 0.5) answer = 'fake';
  const sweep = answer === 'fake' && difficulty !== 'easy';
  return {
    id: `trap-${difficulty}-${seed}`,
    rule: RULE_VERSION,
    instrument: inst,
    visible,
    after,
    level,
    side: up ? 'resistance' : 'support',
    seconds: d.trapSeconds,
    answer,
    explain: answer === 'real' ? 'trap.explain.real' : answer === 'fake' ? (sweep ? 'trap.explain.sweep' : 'trap.explain.fake') : 'trap.explain.invalid',
    stats: { closesBeyond, lookahead: TRAP_LOOKAHEAD },
  };
}

export function scoreTrap(scenario, choice, difficulty) {
  const d = DIFFICULTIES[difficulty];
  if (choice == null) return { outcome: 'timeout', points: d.loss, reason: 'timeout' };
  if (scenario.answer === 'invalid') return { outcome: 'draw', points: 0, reason: 'invalid' };
  const win = choice === scenario.answer;
  return { outcome: win ? 'win' : 'loss', points: win ? d.win : d.loss, reason: win ? 'right' : 'wrong' };
}

// ---------- Chart Sniper ----------
export const SNIPER_REVEAL = 24;
export const SNIPER_WEIGHTS = Object.freeze({ entry: 40, outcome: 40, risk: 20 });

export function sniperScenario(difficulty, seed = freshSeed('sniper')) {
  const d = DIFFICULTIES[difficulty];
  const rng = rngFrom(seed);
  const inst = pick(rng, INSTRUMENTS);
  const step = inst.step * d.vol;
  const visible = makeCandles(rng, { start: inst.base, step, n: Math.max(36, d.context + 12), drift: (rng() - 0.5) * 0.3 });
  const after = continueFrom(visible, rng, { step, n: SNIPER_REVEAL, drift: (rng() - 0.5) * 0.7 });
  const last = visible[visible.length - 1].c;
  const a = atr(visible);
  return {
    id: `sniper-${difficulty}-${seed}`,
    rule: RULE_VERSION,
    instrument: inst,
    visible,
    after,
    atr: a,
    defaults: { side: 'buy', entry: last, sl: last - a * 1.5, tp: last + a * 2.5 },
  };
}

/** Level order: Buy needs SL < Entry < TP; Sell needs TP < Entry < SL. */
export function validateSetup({ side, entry, sl, tp }) {
  if (![entry, sl, tp].every(Number.isFinite)) return 'sniper.invalid.missing';
  if (side === 'buy' && !(sl < entry && entry < tp)) return 'sniper.invalid.buy';
  if (side === 'sell' && !(tp < entry && entry < sl)) return 'sniper.invalid.sell';
  return null;
}

export function riskReward({ entry, sl, tp }) {
  const risk = Math.abs(entry - sl);
  const reward = Math.abs(tp - entry);
  return { risk, reward, rr: risk > 0 ? reward / risk : 0 };
}

/**
 * Fill rules: Entry fills when a reveal candle trades through it. After the fill, a candle that touches
 * both TP and SL counts as SL first (conservative). No fill, or neither level by the end, is a draw.
 */
export function scoreSniper(scenario, setup, difficulty) {
  const d = DIFFICULTIES[difficulty];
  const { side, entry, sl, tp } = setup;
  const dir = side === 'buy' ? 1 : -1;
  let filledAt = -1;
  let exitAt = -1;
  let exit = null;
  scenario.after.forEach((c, i) => {
    if (exit) return;
    if (filledAt < 0) {
      if (c.l <= entry && c.h >= entry) filledAt = i;
      else return;
    }
    const hitSl = dir > 0 ? c.l <= sl : c.h >= sl;
    const hitTp = dir > 0 ? c.h >= tp : c.l <= tp;
    if (hitSl) {
      exit = 'sl';
      exitAt = i;
    } else if (hitTp) {
      exit = 'tp';
      exitAt = i;
    }
  });

  // entry accuracy: distance from the best price reached in the first 8 reveal candles (reference zone)
  const window = scenario.after.slice(0, 8);
  const best = dir > 0 ? Math.min(...window.map((c) => c.l)) : Math.max(...window.map((c) => c.h));
  const distance = Math.abs(entry - best) / (scenario.atr || 1);
  const entryScore = Math.round(SNIPER_WEIGHTS.entry * Math.max(0, 1 - distance / 3));
  const outcomeScore = exit === 'tp' ? SNIPER_WEIGHTS.outcome : exit === 'sl' ? 0 : filledAt >= 0 ? 16 : 8;
  const { rr, risk } = riskReward(setup);
  const stopAtr = risk / (scenario.atr || 1);
  let riskScore = 0;
  if (rr >= 1.5) riskScore += 12;
  else if (rr >= 1) riskScore += 6;
  if (stopAtr >= 0.5 && stopAtr <= 3) riskScore += 8;

  const outcome = exit === 'tp' ? 'win' : exit === 'sl' ? 'loss' : 'draw';
  return {
    outcome,
    points: outcome === 'win' ? d.win : outcome === 'loss' ? d.loss : 0,
    reason: exit === 'tp' ? 'tp' : exit === 'sl' ? 'sl' : filledAt >= 0 ? 'open' : 'unfilled',
    filledAt,
    exitAt,
    score: entryScore + outcomeScore + riskScore,
    breakdown: [
      { key: 'sniper.score.entry', value: entryScore, max: SNIPER_WEIGHTS.entry },
      { key: 'sniper.score.outcome', value: outcomeScore, max: SNIPER_WEIGHTS.outcome },
      { key: 'sniper.score.risk', value: riskScore, max: SNIPER_WEIGHTS.risk },
    ],
  };
}

// ---------- Weekly: Friday Close and Monday Opening Gap ----------
/** Next Friday 16:00 New York time, as an absolute instant. */
export function nextFridayCutoff(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  let add = (5 - dow + 7) % 7;
  if (add === 0 && Number(get('hour')) >= 16) add = 7;
  const guess = Date.UTC(Number(get('year')), Number(get('month')) - 1, Number(get('day')) + add, 21, 0);
  const nyHour = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', hourCycle: 'h23' }).format(guess)
  );
  return new Date(guess - (nyHour - 16) * 3600000);
}

/** Monday gap cutoff: the Friday close itself; settles at the Monday open. */
export function weeklyScenario(symbol = 'XAUUSD') {
  const inst = INSTRUMENTS.find((i) => i.symbol === symbol) || INSTRUMENTS[0];
  const cutoff = nextFridayCutoff();
  const rng = rngFrom(Math.floor(cutoff.getTime() / 86400000) + symbol.length * 97 + symbol.charCodeAt(0));
  const candles = makeCandles(rng, {
    start: inst.base * 0.94,
    step: inst.step * 6,
    n: 26,
    drift: 0.12,
    startTime: cutoff.getTime() - 26 * 7 * 86400000,
    minutes: 7 * 24 * 60,
  });
  return {
    id: `weekly-${symbol}-${cutoff.toISOString().slice(0, 10)}`,
    instrument: inst,
    candles,
    cutoff,
    last: candles[candles.length - 1].c,
  };
}

// ---------- points ledger (practice: kept on this device until the server engine lands) ----------
const LEDGER_KEY = 'tikker.arena.ledger';
const QUEST_KEY = 'tikker.arena.quest';
const WEEKLY_KEY = 'tikker.arena.weekly';

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function readLedger() {
  try {
    const raw = JSON.parse(localStorage.getItem(LEDGER_KEY) || 'null');
    if (raw && raw.month === monthKey()) return raw;
  } catch {
    /* fall through */
  }
  return { month: monthKey(), balance: 0, streak: 0, best: 0, played: 0, wins: 0, history: [] };
}

/** Applies one result exactly once (keyed by scenario id) and returns the new ledger. */
export function applyResult({ scenarioId, game, difficulty, outcome, points, score }) {
  const ledger = readLedger();
  if (ledger.history.some((h) => h.scenarioId === scenarioId)) return ledger;
  const before = ledger.balance;
  ledger.balance = Math.max(BALANCE_FLOOR, Math.round((ledger.balance + points) * 10) / 10);
  ledger.played += 1;
  if (outcome === 'win') {
    ledger.wins += 1;
    ledger.streak += 1;
    ledger.best = Math.max(ledger.best, ledger.streak);
  } else if (outcome !== 'draw') {
    ledger.streak = 0;
  }
  ledger.history = [
    {
      scenarioId,
      game,
      difficulty,
      outcome,
      points: Math.round((ledger.balance - before) * 10) / 10,
      score: score ?? null,
      at: Date.now(),
      rule: RULE_VERSION,
    },
    ...ledger.history,
  ].slice(0, 60);
  try {
    localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
  } catch {
    /* storage unavailable */
  }
  return ledger;
}

export const QUEST_MISSIONS = Object.freeze([
  { id: 'structure', game: 'candle', rounds: 3, pass: 2 },
  { id: 'liquidity', game: 'trap', rounds: 3, pass: 2 },
  { id: 'risk', game: 'sniper', rounds: 2, pass: 1 },
  { id: 'chaos', game: 'candle', rounds: 4, pass: 3, difficulty: 'brutal' },
  { id: 'boss', game: 'boss', rounds: 1, pass: 1 },
]);

export function readQuest() {
  try {
    const raw = JSON.parse(localStorage.getItem(QUEST_KEY) || 'null');
    if (raw && Array.isArray(raw.done)) {
      const known = new Set(QUEST_MISSIONS.map((m) => m.id));
      const done = raw.done.filter((id) => known.has(id));
      return { done, badges: Array.isArray(raw.badges) ? raw.badges.filter((id) => known.has(id)) : [...done] };
    }
  } catch {
    /* fall through */
  }
  return { done: [], badges: [] };
}

export function completeMission(id) {
  const quest = readQuest();
  if (!quest.done.includes(id)) quest.done = [...quest.done, id];
  if (!quest.badges.includes(id)) quest.badges = [...quest.badges, id];
  try {
    localStorage.setItem(QUEST_KEY, JSON.stringify(quest));
  } catch {
    /* storage unavailable */
  }
  return quest;
}

export function readWeekly() {
  try {
    return JSON.parse(localStorage.getItem(WEEKLY_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

export function saveWeekly(entry) {
  const all = readWeekly();
  all[entry.id] = entry;
  try {
    localStorage.setItem(WEEKLY_KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
  return all;
}

// ---------- Final Boss ----------
/** Drawdown baseline is the starting capital; open positions count (equity, not balance); at expiry the position closes at the last price. */
export const BOSS = Object.freeze({ capital: 10000, target: 0.03, maxDrawdown: 0.02, seconds: 300 });

export function bossScenario(seed = freshSeed('boss')) {
  const rng = rngFrom(seed);
  const inst = INSTRUMENTS.find((i) => i.symbol === 'XAUUSD');
  const candles = [];
  let price = inst.base;
  let regime = 0;
  for (let i = 0; i < BOSS.seconds + 40; i += 1) {
    if (i % 25 === 0) regime = (rng() - 0.5) * 0.9;
    const o = price;
    const c = o + (rng() - 0.5 + regime) * inst.step * 1.2;
    candles.push({
      t: Date.UTC(2026, 11, 8, 10, 0) + i * 60000,
      o,
      c,
      h: Math.max(o, c) + rng() * inst.step * 0.5,
      l: Math.min(o, c) - rng() * inst.step * 0.5,
    });
    price = c;
  }
  // lot sized so one ATR move ≈ 0.4% of capital
  return { id: `boss-${seed}`, rule: RULE_VERSION, instrument: inst, candles, lot: 15 };
}
