/** Stroke icons aligned with design-mock `I` set. */
const ICONS = {
  home: (
    <path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-8.5Z" />
  ),
  news: (
    <>
      <path d="M5 5h11a3 3 0 0 1 3 3v11H8a3 3 0 0 1-3-3V5Z" />
      <path d="M8 9h8M8 13h6" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </>
  ),
  chart: <path d="M5 19V9M10 19V5M15 19v-7M20 19V8" />,
  signal: <path d="M13 3 5 14h7l-1 7 8-11h-7l1-7Z" />,
  chat: <path d="M5 18.5V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 2.5Z" />,
  game: (
    <>
      <rect x="3" y="8" width="18" height="10" rx="3" />
      <path d="M8 13h2m-1-1v2M15.5 12h.01M18 14h.01" />
    </>
  ),
  users: (
    <>
      <path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" />
      <circle cx="9.5" cy="8" r="3" />
      <path d="M20 19v-1a3.5 3.5 0 0 0-2.5-3.35M16 5.13a3 3 0 0 1 0 5.74" />
    </>
  ),
  role: <path d="M12 3 5 6v5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />,
  bell: (
    <>
      <path d="M7 10a5 5 0 0 1 10 0c0 5 2 6 2 6H5s2-1 2-6Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </>
  ),
  support: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="m5.6 5.6 3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9" />
    </>
  ),
  broker: (
    <>
      <path d="M4 19h16M6 19V8l6-4 6 4v11" />
      <path d="M10 19v-5h4v5" />
    </>
  ),
  logout: (
    <>
      <path d="M10 7V5a2 2 0 0 1 2-2h7v18h-7a2 2 0 0 1-2-2v-2" />
      <path d="M15 12H3m0 0 3-3m-3 3 3 3" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  mail: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="m4 8 8 5 8-5" />
    </>
  ),
  megaphone: (
    <>
      <path d="M4 10v4h3l6 4V6L7 10H4Z" />
      <path d="M17 9.5a3 3 0 0 1 0 5" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M3 10h18M7 14h4" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </>
  ),
  candles: (
    <>
      <path d="M7 4v3M7 15v5M17 3v4M17 14v4" />
      <rect x="4.5" y="7" width="5" height="8" rx="1" />
      <rect x="14.5" y="7" width="5" height="7" rx="1" />
    </>
  ),
  desk: (
    <>
      <rect x="3.5" y="3.5" width="7" height="9" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="5" rx="1.5" />
      <rect x="13.5" y="11.5" width="7" height="9" rx="1.5" />
      <rect x="3.5" y="15.5" width="7" height="5" rx="1.5" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
};

// Aliases used across nav / account menus
ICONS.client = ICONS.users;
ICONS.cal = ICONS.calendar;
ICONS.bolt = ICONS.signal;
ICONS.shield = ICONS.role;
ICONS.ib = ICONS.broker;
ICONS.life = ICONS.support;
ICONS.gear = ICONS.settings;

function NavIcon({ name, className = '' }) {
  const glyph = ICONS[name] || ICONS.home;

  return (
    <span className={`nav-icon ${className}`.trim()} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        {glyph}
      </svg>
    </span>
  );
}

export default NavIcon;
