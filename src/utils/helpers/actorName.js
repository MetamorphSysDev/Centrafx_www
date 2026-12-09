export function personLabel(firstName, lastName, fallback = '') {
  return [firstName, lastName].filter(Boolean).join(' ').trim() || fallback;
}

/** Two-letter mark from a real name (never from UI labels like “You”). */
export function initialsFrom(...parts) {
  const tokens = parts
    .flatMap((part) => String(part || '').trim().split(/[\s@_.-]+/))
    .map((part) => part.replace(/[^A-Za-z\u0600-\u06FF]/g, ''))
    .filter(Boolean);
  if (!tokens.length) return '?';
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return `${tokens[0][0]}${tokens[1][0]}`.toUpperCase();
}

export function actorFullName(actor) {
  const first = actor?.firstName ?? actor?.first_name ?? '';
  const last = actor?.lastName ?? actor?.last_name ?? '';
  const joined = `${first} ${last}`.trim();
  return joined || String(actor?.name ?? '').trim();
}

export function actorFirstName(actor) {
  return actorFullName(actor).split(/\s+/)[0] || '';
}

export function actorInitials(actor) {
  const fromName = initialsFrom(actorFullName(actor));
  if (fromName !== '?') return fromName;
  return String(actor?.email ?? 'U').slice(0, 2).toUpperCase();
}
