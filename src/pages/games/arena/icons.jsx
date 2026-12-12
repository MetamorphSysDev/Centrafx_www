/** Line icons for the Arena, 24px grid, 1.75 stroke, currentColor. */
const base = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: 'false',
};

export const ICONS = {
  sniper: (
    <svg {...base}>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="1.5" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </svg>
  ),
  candle: (
    <svg {...base}>
      <path d="M7 3v4M7 15v6M17 3v3M17 13v8" />
      <rect x="5" y="7" width="4" height="8" rx="1" />
      <rect x="15" y="6" width="4" height="7" rx="1" />
    </svg>
  ),
  trap: (
    <svg {...base}>
      <path d="M3 9h18" strokeDasharray="2 2.5" />
      <path d="M4 18l5-6 3 3 3-8 2 4 3 1" />
    </svg>
  ),
  weekly: (
    <svg {...base}>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4M12 13.5v3l2 1" />
    </svg>
  ),
  quest: (
    <svg {...base}>
      <path d="M4 19c3-1 3-5 6-6s4 2 6 0 2-6 4-8" />
      <circle cx="4" cy="19" r="1.5" />
      <path d="M17 3l3 2-3 2" />
    </svg>
  ),
  boss: (
    <svg {...base}>
      <path d="M4 17l1.5-9 4 4L12 6l2.5 6 4-4L20 17z" />
      <path d="M4 20h16" />
    </svg>
  ),
  check: (
    <svg {...base}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  lock: (
    <svg {...base}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" />
    </svg>
  ),
  play: (
    <svg {...base}>
      <path d="M8 5.5v13l10-6.5z" />
    </svg>
  ),
  up: (
    <svg {...base}>
      <path d="M7 17L17 7M9 7h8v8" />
    </svg>
  ),
  down: (
    <svg {...base}>
      <path d="M7 7l10 10M17 9v8H9" />
    </svg>
  ),
  chevron: (
    <svg {...base}>
      <path d="M9.5 6l6 6-6 6" />
    </svg>
  ),
  back: (
    <svg {...base}>
      <path d="M14.5 6l-6 6 6 6" />
    </svg>
  ),
  sound: (
    <svg {...base}>
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
      <path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" />
    </svg>
  ),
  mute: (
    <svg {...base}>
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  ),
  flame: (
    <svg {...base}>
      <path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 3-5.2 3.6-8.4 2.2 1.4 3.4 3.4 3.4 5.4 1-.6 1.6-1.6 1.8-2.8 1.8 1.4 3.2 3.4 3.2 5.8 0 3.2-2.4 5.6-6 5.6z" />
    </svg>
  ),
  clock: (
    <svg {...base}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  trophy: (
    <svg {...base}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M8 6H5v1.5A3.5 3.5 0 0 0 8.5 11M16 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5" />
      <path d="M12 13v4M8.5 20h7M10 17h4" />
    </svg>
  ),
  close: (
    <svg {...base}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
};
