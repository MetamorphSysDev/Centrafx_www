import { DATA_PERMISSIONS } from './permission-constants';

export const PAGE_SIZE = 15;

export const PASSWORD_MIN = 8;

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'CentraFX';
export const BRAND_TAGLINE = 'Trade smarter. Grow stronger.';

export const AUTH_STORAGE_KEYS = {
  PERSISTENT: 'centrafx-user',
  SESSION: 'centrafx-user-session',
};

export const AUTH_ME_TIMEOUT_MS = 15000;

export const PUBLIC_AUTH_PATHS = Object.freeze([
  '/auth/login',
  '/auth/invite-signup',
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
  VERIFY_EMAIL: '/verify-email/:token',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password/:token',
  MAIN: '/main',
  NEWS: '/news',
  CALENDAR: '/calendar',
  ANALYSIS: '/analysis',
  SIGNALS: '/signals',
  COMMUNITY: '/community',
  GAMES: '/games',
  SETTINGS: '/settings',
  NOTIFICATIONS: '/notifications',
  SUPPORT: '/support',
  ADMIN_IBS: '/admin/ibs',
  ADMIN_CLIENTS: '/admin/clients',
  ADMIN_INVITATIONS: '/admin/invitations',
  ADMIN_ANNOUNCEMENTS: '/admin/announcements',
  ADMIN_SUBSCRIPTIONS: '/admin/subscriptions',
  ADMIN_SUPPORT: '/admin/support',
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
  AUTH_VERIFY_EMAIL: '/auth/verify-email',
  HEALTH: '/health',
  MAIN_DASHBOARD: '/main',
  NEWS: '/news',
  NEWS_BREAKING: '/news',
  CALENDAR: '/calendar',
  ANALYSIS: '/analyses',
  SIGNALS: '/signals',
  SIGNALS_PUBLISH: '/signals',
  CHAT_ROOMS: '/chat/rooms',
  CHAT_ROOMS_ME: '/chat/rooms/me',
  CHAT_NETWORK_USERS: '/chat/network/users',
  CHAT_STREAM: '/chat/rooms',
  CHAT_STREAM_TICKET: (roomId) => `/chat/rooms/${roomId}/stream-ticket`,
  CHAT_ROOM_MEMBERS: (roomId) => `/chat/rooms/${roomId}/members`,
  GAMES: '/games',
  GAMES_CANDLE: '/games',
  GAMES_LEADERBOARD: '/games',
  // Trailing slash avoids browsers replaying a cached 301 from /notifications ->
  // http://localhost:8080/notifications/ which strips Authorization.
  NOTIFICATIONS: '/notifications/',
  SYSTEM_NOTIFICATIONS: '/system-notifications',
  SETTINGS: '/settings',
  PROFILE: '/profile',
  ADMIN_IBS: '/ibs',
  ADMIN_CLIENTS: '/clients',
  ADMIN_INVITATIONS: '/invitations',
  ADMIN_ANNOUNCEMENTS: '/announcements',
  ADMIN_SUBSCRIPTIONS: '/subscriptions',
  ADMIN_SUPPORT: '/support',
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
export const PLATFORM_NAV_GROUPS = [
  {
    titleKey: 'nav.group.overview',
    items: [
      { path: ROUTES.MAIN, labelKey: 'nav.main', icon: 'home', end: true },
    ],
  },
  {
    titleKey: 'nav.group.markets',
    items: [
      { path: ROUTES.NEWS, labelKey: 'nav.news', icon: 'news' },
      { path: ROUTES.CALENDAR, labelKey: 'nav.calendar', icon: 'calendar' },
      { path: ROUTES.ANALYSIS, labelKey: 'nav.analysis', icon: 'chart' },
    ],
  },
  {
    titleKey: 'nav.group.trading',
    items: [
      { path: ROUTES.SIGNALS, labelKey: 'nav.signals', icon: 'signal' },
    ],
  },
  {
    titleKey: 'nav.group.community',
    items: [
      { path: ROUTES.COMMUNITY, labelKey: 'nav.chat', icon: 'chat' },
    ],
  },
  {
    titleKey: 'nav.group.games',
    items: [
      { path: ROUTES.GAMES, labelKey: 'nav.games', icon: 'game' },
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

export const ADMIN_NAV_GROUPS = [
  {
    titleKey: 'nav.group.access',
    items: [
      { path: ROUTES.ADMIN_USERS, labelKey: 'nav.users', icon: 'users', permission: DATA_PERMISSIONS.USER_LIST },
      { path: ROUTES.ADMIN_ROLES, labelKey: 'nav.roles', icon: 'role', permission: DATA_PERMISSIONS.ROLE_LIST },
    ],
  },
  {
    titleKey: 'nav.group.crm',
    items: [
      { path: ROUTES.ADMIN_IBS, labelKey: 'nav.ibs', icon: 'broker', permission: DATA_PERMISSIONS.IB_LIST },
      {
        path: ROUTES.ADMIN_CLIENTS,
        labelKey: 'nav.clients',
        icon: 'client',
        anyPermissions: [DATA_PERMISSIONS.CLIENT_LIST, DATA_PERMISSIONS.CLIENT_REASSIGN_IB],
      },
      { path: ROUTES.ADMIN_INVITATIONS, labelKey: 'nav.invitations', icon: 'mail', permission: DATA_PERMISSIONS.INVITATION_LIST },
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
      { path: ROUTES.ADMIN_SUBSCRIPTIONS, labelKey: 'nav.subscriptions', icon: 'card', permission: DATA_PERMISSIONS.SUBSCRIPTION_LIST },
      { path: ROUTES.ADMIN_SUPPORT, labelKey: 'nav.supportInbox', icon: 'support', permission: DATA_PERMISSIONS.SUPPORT_INBOX },
    ],
  },
];

export const IB_NAV_GROUPS = [
  {
    titleKey: 'nav.group.ib',
    items: [
      { path: ROUTES.IB_MY_CLIENTS, labelKey: 'nav.myClients', icon: 'client' },
      { path: ROUTES.IB_BROKERS, labelKey: 'nav.brokers', icon: 'broker' },
      { path: ROUTES.IB_INVITATIONS, labelKey: 'nav.invitations', icon: 'mail' },
      { path: ROUTES.IB_ANNOUNCEMENTS, labelKey: 'nav.announcements', icon: 'megaphone' },
      { path: ROUTES.IB_SIGNALS_DESK, labelKey: 'nav.signalsDesk', icon: 'signal' },
      { path: ROUTES.IB_COMMUNITY, labelKey: 'nav.ibChat', icon: 'chat' },
      { path: ROUTES.IB_SUPPORT, labelKey: 'nav.ibSupport', icon: 'support' },
    ],
  },
];

export const MOBILE_BOTTOM_NAV = [
  { path: ROUTES.MAIN, labelKey: 'nav.main', icon: 'home' },
  { path: ROUTES.SIGNALS, labelKey: 'nav.signals', icon: 'signal' },
  { path: ROUTES.COMMUNITY, labelKey: 'nav.chat', icon: 'chat' },
  { path: ROUTES.CALENDAR, labelKey: 'nav.calendar', icon: 'calendar' },
  { path: ROUTES.SETTINGS, labelKey: 'nav.more', icon: 'menu' },
];

export const SIGNAL_DIRECTIONS = {
  BUY: 'buy',
  SELL: 'sell',
};

export const CANDLE_TIMEFRAMES = [
  { value: '1m', labelKey: 'games.timeframe.1m' },
  { value: '5m', labelKey: 'games.timeframe.5m' },
  { value: '1d', labelKey: 'games.timeframe.1d' },
];

export const CANDLE_DIRECTIONS = [
  { value: 'above', labelKey: 'games.direction.above' },
  { value: 'below', labelKey: 'games.direction.below' },
];