const firstFilled = (...values) => values.find((value) => typeof value === 'string' && value.trim()) || null;

function deriveStatus(row) {
  if (row.status) return row.status;
  if (row.account_status) return row.account_status;
  if (typeof row.is_active === 'boolean') return row.is_active ? 'active' : 'inactive';
  return null;
}

/**
 * Adds the camelCase fields the generic directory columns read (name, status, createdAt)
 * without touching the original keys, so page-specific columns keep working.
 */
export function toListRow(row) {
  if (!row || typeof row !== 'object') return row;
  const fullName = [row.first_name, row.last_name].filter(Boolean).join(' ');
  return {
    ...row,
    id: row.id ?? row.uuid,
    name: firstFilled(row.name, row.nickname, row.display_name, fullName, row.title, row.company_name, row.subject),
    status: deriveStatus(row),
    createdAt: row.createdAt ?? row.created_at ?? null,
  };
}
