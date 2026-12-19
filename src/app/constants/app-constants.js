import { DATA_PERMISSIONS } from './permission-constants';

export const PAGE_SIZE = 15;

export const PASSWORD_MIN = 8;

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'tikker.trade';
export const BRAND_TAGLINE = 'Trade smarter. Grow stronger.';

export const AUTH_STORAGE_KEYS = {
  PERSISTENT: 'centrafx-user',
  SESSION: 'centrafx-user-session',
};

export const AUTH_ME_TIMEOUT_MS = 15000;

export const PUBLIC_AUTH_PATHS = Object.freeze([
  '/auth/invitation',
  '/auth/login',
  '/auth/invite-signup',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email'
]);

export const ACTOR_TYPES = {
  CLIENT: 'client',
  ADMIN: 'admin',
  IB: 'ib',
  SIGNAL_PROVIDER: 'signal_provider',
};

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  INVITE_SIGNUP: '/invite/:token',
  REGISTER: '/register',
  VERIFY_EMAIL: '/verify-email/:token',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password/:token',
  MAIN: '/main',
  ADMIN_HOME: '/admin/home',
  IB_HOME: '/ib/home',
  NEWS: '/news',
  CALENDAR: '/calendar',
  ANALYSIS: '/analysis',
  MARKETS: '/markets',
  SIGNALS: '/signals',
  COMMUNITY: '/community',
  GAMES: '/games',
  GAMES_CANDLE: '/games/candle',
  GAMES_CANDLE_RULES: '/games/candle/rules',
  GAMES_TRAP: '/games/trap',
  GAMES_TRAP_RULES: '/games/trap/rules',
  GAMES_SNIPER: '/games/sniper',
  GAMES_SNIPER_RULES: '/games/sniper/rules',
  GAMES_LEADERBOARD: '/games/leaderboard',
  GAMES_HISTORY: '/games/history',
  SETTINGS: '/settings',
  NOTIFICATIONS: '/notifications',
  SUPPORT: '/support',
  SUPPORT_TICKET: '/support/:uuid',
  ADMIN_IBS: '/admin/ibs',
  ADMIN_CLIENTS: '/admin/clients',
  ADMIN_INVITATIONS: '/admin/invitations',
  ADMIN_ANNOUNCEMENTS: '/admin/announcements',
  ADMIN_SUBSCRIPTIONS: '/admin/subscriptions',
  ADMIN_SUPPORT: '/admin/support',
  ADMIN_SUPPORT_TICKET: '/admin/support/:uuid',
  ADMIN_SYSTEM_NOTIFICATIONS: '/admin/system-notifications',
  ADMIN_USERS: '/admin/users',
  ADMIN_USERS_NEW: '/admin/users/new',
  ADMIN_USER_DETAIL: '/admin/users/:uuid',
  ADMIN_ROLES: '/admin/roles',
  ADMIN_ROLES_NEW: '/admin/roles/new',
  ADMIN_ROLE_DETAIL: '/admin/roles/:uuid',
  IB_MY_CLIENTS: '/ib/clients',
  IB_BROKERS: '/ib/brokers',
  IB_INVITATIONS: '/ib/invitations',
  IB_ANNOUNCEMENTS: '/ib/announcements',
  IB_SIGNALS_DESK: '/ib/signals-desk',
  IB_COMMUNITY: '/ib/community',
  IB_SUPPORT: '/ib/support',
  IB_SUPPORT_TICKET: '/ib/support/:uuid',
  FORBIDDEN: '/403',
  NOT_FOUND: '/404',
};

export const API_ROUTES = {
  AUTH_LOGIN: '/auth/login',
  AUTH_LOGOUT: '/auth/logout',
  AUTH_ME: '/auth/me',
  AUTH_REFRESH: '/auth/refresh',
  AUTH_FORGOT_PASSWORD: '/auth/forgot-password',
  AUTH_RESET_PASSWORD: '/auth/reset-password',
  AUTH_INVITE_SIGNUP: '/auth/register',
  AUTH_INVITATION_PREVIEW: '/auth/invitation',
  AUTH_VERIFY_EMAIL: '/auth/verify-email',
  HEALTH: '/health',
  MAIN_DASHBOARD: '/main',
  MARKET_QUOTES: '/market/quotes',
  MARKET_QUOTES_STREAM: '/market/quotes/stream',
  MARKET_QUOTES_STREAM_TICKET: '/market/quotes/stream-ticket',
  NEWS: '/news',
  NEWS_BREAKING: '/news',
  CALENDAR: '/calendar/events',
  CALENDAR_REMINDERS: '/calendar/reminders',
  ANALYSIS: '/analyses',
  SIGNALS: '/signals',
  SIGNALS_PUBLISH: '/signals',
  SIGNAL_PROVIDERS: '/signals/providers',
  SIGNAL_PROVIDER_FOLLOW: (providerUserUuid) => `/signals/providers/${encodeURIComponent(providerUserUuid)}/follow`,
  CHAT_ROOMS: '/chat/rooms',
  CHAT_ROOMS_ME: '/chat/rooms/me',
  CHAT_NETWORK_USERS: '/chat/network/users',
  CHAT_STREAM: '/chat/rooms',
  CHAT_STREAM_TICKET: (roomId) => `/chat/rooms/${roomId}/stream-ticket`,
  CHAT_ROOM_MEMBERS: (roomId) => `/chat/rooms/${roomId}/members`,
  GAMES: '/games',
  GAMES_STATS: '/games/stats',
  GAMES_LEADERBOARD: '/games/leaderboard',
  GAMES_HISTORY: '/games/history',
  GAMES_CANDLE_START: '/games/candle_prediction/sessions/start',
  GAMES_CANDLE_RESUME: '/games/candle_prediction/sessions/resume',
  GAMES_CANDLE_SUBMIT: (sessionUuid) => `/games/candle_prediction/sessions/${sessionUuid}/submit`,
  GAMES_CANDLE_EXPIRE: (sessionUuid) => `/games/candle_prediction/sessions/${sessionUuid}/expire`,
  GAMES_TRAP_START: '/games/market_trap/sessions/start',
  GAMES_TRAP_RESUME: '/games/market_trap/sessions/resume',
  GAMES_TRAP_SUBMIT: (sessionUuid) => `/games/market_trap/sessions/${sessionUuid}/submit`,
  GAMES_TRAP_EXPIRE: (sessionUuid) => `/games/market_trap/sessions/${sessionUuid}/expire`,
  GAMES_SNIPER_START: '/games/chart_sniper/sessions/start',
  GAMES_SNIPER_RESUME: '/games/chart_sniper/sessions/resume',
  GAMES_SNIPER_SUBMIT: (sessionUuid) => `/games/chart_sniper/sessions/${sessionUuid}/submit`,
  GAMES_SNIPER_EXPIRE: (sessionUuid) => `/games/chart_sniper/sessions/${sessionUuid}/expire`,
  GAMES_SNIPER_ABANDON: (runUuid) => `/games/chart_sniper/runs/${runUuid}/abandon`,
  // Trailing slash avoids browsers replaying a cached 301 from /notifications ->
  // http://localhost:8080/notifications/ which strips Authorization.
  NOTIFICATIONS: '/notifications/',
  NOTIFICATIONS_UNREAD_COUNT: '/notifications/unread-count',
  NOTIFICATIONS_READ_ALL: '/notifications/read-all',
  NOTIFICATION_PREFERENCES: '/notification-preferences',
  PUSH_VAPID_PUBLIC_KEY: '/push/vapid-public-key',
  PUSH_SUBSCRIBE: '/push/subscribe',
  SYSTEM_NOTIFICATIONS: '/system-notifications',
  SETTINGS: '/settings',
  SETTINGS_PUBLIC: '/settings/public',
  PROFILE: '/profile',
  ADMIN_IBS: '/ibs',
  ADMIN_CLIENTS: '/clients',
  ADMIN_INVITATIONS: '/invitations',
  ADMIN_ANNOUNCEMENTS: '/announcements',
  ADMIN_SUBSCRIPTIONS: '/subscriptions',
  ADMIN_SUPPORT: '/support',
  SUPPORT: '/support',
  SUPPORT_UNREAD_COUNT: '/support/unread-count',
  ADMIN_USERS: '/users',
  ADMIN_ROLES: '/roles',
  IB_CLIENTS: '/clients',
  IB_BROKERS: '/brokers',
  IB_INVITATIONS: '/invitations',
  IB_ANNOUNCEMENTS: '/announcements',
  IB_SUPPORT: '/support',
  UPLOADS: '/uploads',
};

/** Client-side accept map for notification image dropzone (server still verifies magic bytes). */
export const NOTIFICATION_IMAGE_ACCEPT = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/gif': ['.gif'],
  'image/webp': ['.webp'],
};

export const NOTIFICATION_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export const NOTIFICATION_AUDIENCE = {
  ALL: 'all',
  ROLE: 'role',
};

export const NOTIFICATION_PRIMARY_ROLE = {
  CLIENT: 'client',
  IB: 'ib',
  STAFF: 'staff',
  ADMIN: 'admin',
  SIGNAL_PROVIDER: 'signal_provider',
};

export const NOTIFICATION_CHANNEL = {
  IN_APP: 'in_app',
  PUSH: 'push',
};

export const NOTIFICATION_TYPE = {
  SYSTEM: 'system',
};

export const ACCOUNT_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  PENDING_VERIFICATION: 'pending_verification',
};

/** Who applied a client suspension — IB restore is allowed only for IB-originated ones. */
export const SUSPENSION_REASON = {
  IB: 'ib',
  ADMIN: 'admin',
};

export const SYSTEM_NOTIFICATION_AUDIENCE_OPTIONS = [
  { value: NOTIFICATION_AUDIENCE.ALL, labelKey: 'systemNotifications.audience.all' },
  { value: NOTIFICATION_AUDIENCE.ROLE, labelKey: 'systemNotifications.audience.role' },
];

export const SYSTEM_NOTIFICATION_ROLE_OPTIONS = [
  { value: NOTIFICATION_PRIMARY_ROLE.CLIENT, labelKey: 'nav.clients' },
  { value: NOTIFICATION_PRIMARY_ROLE.IB, labelKey: 'nav.ib' },
  { value: NOTIFICATION_PRIMARY_ROLE.STAFF, labelKey: 'users.roleStaff' },
  { value: NOTIFICATION_PRIMARY_ROLE.ADMIN, labelKey: 'users.roleAdmin' },
  { value: NOTIFICATION_PRIMARY_ROLE.SIGNAL_PROVIDER, labelKey: 'nav.signalsDesk' },
];

export const USER_FORM_ROLE_OPTIONS = [
  { value: NOTIFICATION_PRIMARY_ROLE.STAFF, labelKey: 'users.roleStaff' },
  { value: NOTIFICATION_PRIMARY_ROLE.ADMIN, labelKey: 'users.roleAdmin' },
];

export const ACCOUNT_STATUS_OPTIONS = [
  { value: ACCOUNT_STATUS.ACTIVE, labelKey: 'users.statusActive' },
  { value: ACCOUNT_STATUS.SUSPENDED, labelKey: 'users.statusSuspended' },
  { value: ACCOUNT_STATUS.PENDING_VERIFICATION, labelKey: 'users.statusPending' },
];

export const UPLOAD_CATEGORY = {
  IMAGE: 'image',
  NOTIFICATION_IMAGE: 'notification-image',
};

export const MESSAGES = {
  SESSION_EXPIRED: 'Your session has expired. Please sign in again.',
  GENERIC_ERROR: 'Something went wrong. Please try again.',
  SAVED: 'Changes saved successfully.',
  NOTIFICATION_SENT: 'Notification queued successfully.',
};

export const CHAT_HEARTBEAT_EVENT = 'heartbeat';

export const MOBILE_BREAKPOINT = 700;
export const TABLET_BREAKPOINT = 1100;
export const TABLE_CARD_BREAKPOINT = 640;

/** Platform product areas — visible to every signed-in role (admin included). */
export const NEWS_SECTION_TABS = [
  { path: ROUTES.NEWS, labelKey: 'news.tabs.breaking' },
  { path: ROUTES.CALENDAR, labelKey: 'news.tabs.calendar' },
];

/** Breaking news covers these markets only (requirements §05). */
export const NEWS_INSTRUMENT_FILTERS = [
  { id: 'all', labelKey: 'news.filter.all' },
  { id: 'gold', labelKey: 'news.filter.gold' },
  { id: 'silver', labelKey: 'news.filter.silver' },
  { id: 'oil', labelKey: 'news.filter.oil' },
  { id: 'nasdaq', labelKey: 'news.filter.nasdaq' },
  { id: 'dow', labelKey: 'news.filter.dow' },
  { id: 'sp500', labelKey: 'news.filter.sp500' },
];

/** Analysis publishes at these Beirut times; each run opens a new "edition" of the portal. */
export const ANALYSIS_EDITIONS = [
  { id: 'morning', minutes: 90, label: '01:30' },
  { id: 'afternoon', minutes: 930, label: '15:30' },
];

/** Only IBs and their clients have a private IB chat room (enforced by Centrafx_chat). */
export const CHAT_ACTOR_TYPES = ['ib', 'client'];

export const PLATFORM_NAV_GROUPS = [
  {
    titleKey: 'nav.group.desk',
    items: [
      { path: ROUTES.MAIN, labelKey: 'nav.main', icon: 'home', end: true },
      { path: ROUTES.SIGNALS, labelKey: 'nav.signals', icon: 'signal' },
      { path: ROUTES.COMMUNITY, labelKey: 'nav.chat', icon: 'chat', actorTypes: CHAT_ACTOR_TYPES },
      { path: ROUTES.GAMES, labelKey: 'nav.games', icon: 'game', permission: DATA_PERMISSIONS.GAME_LIST },
    ],
  },
  {
    titleKey: 'nav.group.markets',
    items: [
      { path: ROUTES.MARKETS, labelKey: 'nav.markets', icon: 'candles' },
      { path: ROUTES.ANALYSIS, labelKey: 'nav.analysis', icon: 'chart' },
      { path: ROUTES.NEWS, labelKey: 'nav.news', icon: 'news' },
      { path: ROUTES.CALENDAR, labelKey: 'nav.calendar', icon: 'calendar' },
    ],
  },
];

/** Account destinations live in the header menu / bell (design-mock). */
export const ACCOUNT_NAV_GROUP = {
  titleKey: 'nav.group.account',
  items: [],
};

/** @deprecated Prefer PLATFORM_NAV_GROUPS + ACCOUNT_NAV_GROUP */
export const CLIENT_NAV_GROUPS = [...PLATFORM_NAV_GROUPS, ACCOUNT_NAV_GROUP];

/** The role home leads the first sidebar group for the people who run the desk. */
export const ADMIN_HOME_ITEM = { path: ROUTES.ADMIN_HOME, labelKey: 'nav.operations', icon: 'desk' };
export const IB_HOME_ITEM = { path: ROUTES.IB_HOME, labelKey: 'nav.myDesk', icon: 'desk' };

export const ADMIN_NAV_GROUPS = [
  {
    titleKey: 'nav.group.people',
    items: [
      { path: ROUTES.ADMIN_IBS, labelKey: 'nav.ibs', icon: 'broker', permission: DATA_PERMISSIONS.IB_LIST },
      {
        path: ROUTES.ADMIN_CLIENTS,
        labelKey: 'nav.clients',
        icon: 'client',
        anyPermissions: [DATA_PERMISSIONS.CLIENT_LIST, DATA_PERMISSIONS.CLIENT_REASSIGN_IB],
      },
      { path: ROUTES.ADMIN_INVITATIONS, labelKey: 'nav.invitations', icon: 'mail', permission: DATA_PERMISSIONS.INVITATION_LIST },
      { path: ROUTES.ADMIN_USERS, labelKey: 'nav.users', icon: 'users', permission: DATA_PERMISSIONS.USER_LIST },
      { path: ROUTES.ADMIN_ROLES, labelKey: 'nav.roles', icon: 'role', permission: DATA_PERMISSIONS.ROLE_LIST },
    ],
  },
  {
    titleKey: 'nav.group.publishing',
    items: [
      {
        path: ROUTES.ADMIN_ANNOUNCEMENTS,
        labelKey: 'nav.announcements',
        icon: 'megaphone',
        permission: DATA_PERMISSIONS.ANNOUNCEMENT_CREATE,
      },
      {
        path: ROUTES.ADMIN_SYSTEM_NOTIFICATIONS,
        labelKey: 'nav.systemNotifications',
        icon: 'bell',
        permission: DATA_PERMISSIONS.NOTIFICATION_CREATE,
      },
    ],
  },
  {
    titleKey: 'nav.group.operations',
    items: [
      { path: ROUTES.ADMIN_SUPPORT, labelKey: 'nav.supportInbox', icon: 'support', permission: DATA_PERMISSIONS.SUPPORT_INBOX },
      { path: ROUTES.ADMIN_SUBSCRIPTIONS, labelKey: 'nav.subscriptions', icon: 'card', permission: DATA_PERMISSIONS.SUBSCRIPTION_LIST },
    ],
  },
];

export const IB_NAV_GROUPS = [
  {
    titleKey: 'nav.group.ib',
    items: [
      { path: ROUTES.IB_SIGNALS_DESK, labelKey: 'nav.signalsDesk', icon: 'signal' },
      { path: ROUTES.IB_MY_CLIENTS, labelKey: 'nav.myClients', icon: 'client' },
      { path: ROUTES.IB_INVITATIONS, labelKey: 'nav.invitations', icon: 'mail' },
      { path: ROUTES.IB_BROKERS, labelKey: 'nav.brokers', icon: 'broker' },
      { path: ROUTES.IB_ANNOUNCEMENTS, labelKey: 'nav.announcements', icon: 'megaphone' },
      { path: ROUTES.IB_COMMUNITY, labelKey: 'nav.ibChat', icon: 'chat' },
      { path: ROUTES.IB_SUPPORT, labelKey: 'nav.ibSupport', icon: 'support' },
    ],
  },
];

export const SIGNAL_INSTRUMENT_OPTIONS = [
  { value: 'XAUUSD', labelKey: 'instrument.XAUUSD' },
  { value: 'XAGUSD', labelKey: 'instrument.XAGUSD' },
  { value: 'NAS100', labelKey: 'instrument.NAS100' },
  { value: 'US30', labelKey: 'instrument.US30' },
  { value: 'USOIL', labelKey: 'instrument.USOIL' },
];

export const SIGNAL_ORDER_TYPE_OPTIONS = [
  { value: 'buy', labelKey: 'order.buy' },
  { value: 'sell', labelKey: 'order.sell' },
  { value: 'buy_limit', labelKey: 'order.buy_limit' },
  { value: 'sell_limit', labelKey: 'order.sell_limit' },
  { value: 'buy_stop', labelKey: 'order.buy_stop' },
  { value: 'sell_stop', labelKey: 'order.sell_stop' },
];

/** Tab bar order follows the mobile concept: Main, News, Signals, Community, More (opens a sheet). */
export const MOBILE_BOTTOM_NAV = [
  { path: ROUTES.MAIN, labelKey: 'nav.main', icon: 'home' },
  { path: ROUTES.NEWS, labelKey: 'nav.news', icon: 'news' },
  { path: ROUTES.SIGNALS, labelKey: 'nav.signals', icon: 'signal' },
  { path: ROUTES.COMMUNITY, labelKey: 'nav.chat', icon: 'chat', actorTypes: CHAT_ACTOR_TYPES },
  { action: 'more', labelKey: 'nav.more', icon: 'menu' },
];

export const MOBILE_MORE_EXTRAS = [
  { path: ROUTES.NOTIFICATIONS, labelKey: 'nav.notifications', icon: 'bell' },
  { path: ROUTES.SUPPORT, labelKey: 'nav.support', icon: 'support' },
  { path: ROUTES.SETTINGS, labelKey: 'nav.settings', icon: 'settings' },
];

export const SIGNAL_DIRECTIONS = {
  BUY: 'buy',
  SELL: 'sell',
};

export const SIGNAL_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  PARTIALLY_CLOSED: 'partially_closed',
  FULLY_CLOSED: 'fully_closed',
  CLOSED: 'closed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
  TP_REACHED: 'tp_reached',
  SL_REACHED: 'sl_reached',
  DRAFT: 'draft',
};

export const SIGNAL_STATUS_OPEN = new Set([
  SIGNAL_STATUS.ACTIVE,
  SIGNAL_STATUS.PARTIALLY_CLOSED,
]);

export const SIGNAL_STATUS_PENDING = new Set([SIGNAL_STATUS.PENDING]);

export const SIGNAL_STATUS_TERMINAL = new Set([
  SIGNAL_STATUS.FULLY_CLOSED,
  SIGNAL_STATUS.CLOSED,
  SIGNAL_STATUS.CANCELLED,
  SIGNAL_STATUS.EXPIRED,
  SIGNAL_STATUS.TP_REACHED,
  SIGNAL_STATUS.SL_REACHED,
  SIGNAL_STATUS.DRAFT,
]);

/** Publisher lifecycle actions allowed per status (desk §08). */
export const SIGNAL_ACTIONS_BY_STATUS = {
  [SIGNAL_STATUS.PENDING]: ['activate', 'cancel', 'move_sl', 'move_tp'],
  [SIGNAL_STATUS.ACTIVE]: ['move_sl', 'move_tp', 'close_half', 'close_full', 'tp_reached', 'sl_reached'],
  [SIGNAL_STATUS.PARTIALLY_CLOSED]: ['move_sl', 'move_tp', 'close_half', 'close_full', 'tp_reached', 'sl_reached'],
};

export const SIGNAL_DESTRUCTIVE_ACTIONS = new Set([
  'cancel',
  'close_half',
  'close_full',
  'tp_reached',
  'sl_reached',
]);

export const CANDLE_TIMEFRAMES = [
  { value: '1m', labelKey: 'games.timeframe.1m' },
  { value: '5m', labelKey: 'games.timeframe.5m' },
  { value: '1d', labelKey: 'games.timeframe.1d' },
];

export const GAME_KEYS = Object.freeze({
  CANDLE_PREDICTION: 'candle_prediction',
  CHART_SNIPER: 'chart_sniper',
  MARKET_TRAP: 'market_trap',
  FRIDAY_CLOSE: 'friday_close',
  TRADING_QUEST: 'trading_quest',
});

export const GAME_DIFFICULTIES = Object.freeze(['easy', 'hard', 'brutal']);

export const CANDLE_DIRECTIONS = [
  { value: 'bullish', labelKey: 'games.direction.bullish' },
  { value: 'bearish', labelKey: 'games.direction.bearish' },
];

/** Static hub tiles for games not yet shipped. */
export const GAMES_COMING_SOON = [
  { gameKey: GAME_KEYS.FRIDAY_CLOSE, titleKey: 'games.titles.fridayClose' },
  { gameKey: GAME_KEYS.TRADING_QUEST, titleKey: 'games.titles.tradingQuest' },
];

export const GAME_TITLE_KEYS = Object.freeze({
  [GAME_KEYS.CANDLE_PREDICTION]: 'games.titles.candlePrediction',
  [GAME_KEYS.CHART_SNIPER]: 'games.titles.chartSniper',
  [GAME_KEYS.MARKET_TRAP]: 'games.titles.marketTrap',
  [GAME_KEYS.FRIDAY_CLOSE]: 'games.titles.fridayClose',
  [GAME_KEYS.TRADING_QUEST]: 'games.titles.tradingQuest',
});

/** Wait after expire 409 (server grace) before resume. */
export const GAMES_EXPIRE_GRACE_RETRY_MS = 1200;

/** sessionStorage prefixes for Chart Sniper line drafts and already-shown results. */
export const SNIPER_DRAFT_PREFIX = 'cfx:sniper:draft:';
export const SNIPER_SEEN_PREFIX = 'cfx:sniper:seen:';