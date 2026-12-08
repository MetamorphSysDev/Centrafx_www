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
  const parts = actorFullName(actor).split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return String(actor?.email ?? 'U').slice(0, 2).toUpperCase();
}
