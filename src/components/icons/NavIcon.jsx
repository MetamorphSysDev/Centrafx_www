const ICONS = {
  home: '⌂',
  news: '◈',
  calendar: '▦',
  chart: '▤',
  signal: '⚡',
  chat: '◉',
  game: '♞',
  settings: '⚙',
  bell: '🔔',
  users: '👥',
  client: '◎',
  mail: '✉',
  megaphone: '📣',
  card: '▣',
  support: '?',
  broker: '⛓',
  role: '⬡',
  menu: '☰',
};

function NavIcon({ name, className = '' }) {
  return (
    <span className={`nav-icon ${className}`.trim()} aria-hidden="true">
      {ICONS[name] || '•'}
    </span>
  );
}

export default NavIcon;