import { ROLE_PERMISSION_MAP } from '@/app/constants/permission-constants';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

export function getPermissionName(perm) {
  if (typeof perm === 'string') return perm;
  return perm?.permissionName || perm?.permission_name || perm?.name || perm?.value || '';
}

export function flattenPermissions(payload) {
  if (Array.isArray(payload)) {
    return payload.map((p) => ({
      id: p.uuid ?? p.id,
      permissionName: getPermissionName(p),
      description: p.description ?? '',
    }));
  }

  if (!payload || typeof payload !== 'object') {
    return [];
  }

  if (Array.isArray(payload.items)) {
    return payload.items.map((p) => ({
      id: p.uuid ?? p.id,
      permissionName: getPermissionName(p),
      description: p.description ?? '',
    }));
  }

  return Object.values(payload).flatMap((actions) =>
    Object.values(actions || {}).map((p) => ({
      id: p.uuid ?? p.id,
      permissionName: getPermissionName(p),
      description: p.description ?? '',
    }))
  );
}

function translatedPart(prefix, value) {
  const key = `${prefix}.${value}`;
  const text = resolveCopy(key);
  return text === key ? humanizePermissionPart(value) : text;
}

function humanizePermissionPart(value) {
  return String(value || '')
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function groupPermissions(permissions) {
  const groups = {};
  permissions.forEach((perm) => {
    const name = getPermissionName(perm);
    if (!name) return;
    const parts = name.split('-').filter(Boolean);
    const category = parts[0] || 'general';
    const action = parts.slice(1).join('-') || category;
    if (!groups[category]) groups[category] = [];
    groups[category].push({
      id: perm.id,
      name,
      action,
      actionLabel: translatedPart('perm.act', action),
      categoryLabel: translatedPart('perm.cat', category),
    });
  });
  return groups;
}

export function permissionLabel(name) {
  return humanizePermissionPart(name);
}

export function permissionGroupLabel(category, fallback) {
  return fallback || humanizePermissionPart(category);
}

export function hasPermission(permissions, permission, isAdmin = false) {
  if (!permission) return true;
  if (isAdmin) return true;
  if (!Array.isArray(permissions)) return false;
  return permissions.includes(permission);
}

export function hasAnyPermission(permissions, list, isAdmin = false) {
  if (isAdmin) return true;
  if (!Array.isArray(list) || list.length === 0) return true;
  return list.some((p) => hasPermission(permissions, p, false));
}

export function permissionsForActorType(actorType) {
  return ROLE_PERMISSION_MAP[actorType] || ROLE_PERMISSION_MAP.client;
}

export function defaultHomeRoute(actorType, isAdmin) {
  if (isAdmin || actorType === 'admin' || actorType === 'staff') {
    return ROUTES.ADMIN_HOME;
  }
  if (actorType === 'ib' || actorType === 'signal_provider') return ROUTES.IB_HOME;
  return ROUTES.MAIN;
}

const SYSTEM_ROLES = ['admin', 'client', 'ib', 'signal_provider', 'staff'];

function systemRoleSlug(name) {
  const slug = String(name || '').trim().toLowerCase().replace(/\s+/g, '_');
  return SYSTEM_ROLES.includes(slug) ? slug : null;
}

/** Built-in role names come from the database in English; show them in the reader's language. */
export function roleNameLabel(name) {
  const slug = systemRoleSlug(name);
  return slug ? resolveCopy(`role.system.${slug}`) : name || '';
}

export function roleDescriptionLabel(name, description) {
  const slug = systemRoleSlug(name);
  return slug ? resolveCopy(`role.system.${slug}.desc`) : description || '';
}

export function planLabel(code) {
  if (!code) return '—';
  const key = `plan.${String(code).toLowerCase()}`;
  const text = resolveCopy(key);
  if (text !== key) return text;
  const plain = String(code).replace(/_/g, ' ');
  return plain.charAt(0).toUpperCase() + plain.slice(1);
}
