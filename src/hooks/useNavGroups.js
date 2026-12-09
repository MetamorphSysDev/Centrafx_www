import { useCallback, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import {
  ADMIN_NAV_GROUPS,
  ACCOUNT_NAV_GROUP,
  PLATFORM_NAV_GROUPS,
  IB_NAV_GROUPS,
} from '@/app/constants/app-constants';

/**
 * Admins see platform product areas + CRM/access.
 * IBs see platform + IB workspace.
 * Clients see platform + account.
 */
export function useNavGroups() {
  const { actorType, isAdmin } = useAuth();

  return useMemo(() => {
    let groups;
    if (isAdmin || actorType === 'admin' || actorType === 'staff') {
      groups = [...PLATFORM_NAV_GROUPS, ...ADMIN_NAV_GROUPS, ACCOUNT_NAV_GROUP];
    } else if (actorType === 'ib' || actorType === 'signal_provider') {
      groups = [...PLATFORM_NAV_GROUPS, ...IB_NAV_GROUPS, ACCOUNT_NAV_GROUP];
    } else {
      groups = [...PLATFORM_NAV_GROUPS, ACCOUNT_NAV_GROUP];
    }
    // Account destinations live in header menu / bell (design-mock).
    return groups.filter((group) => (group.items || []).length > 0);
  }, [actorType, isAdmin]);
}

function navItemVisible(item, { hasPermission, hasAnyPermission, isAdmin, actorType }) {
  if (item.actorTypes?.length && !item.actorTypes.includes(actorType)) return false;
  if (isAdmin) return true;
  if (item.anyPermissions?.length) return hasAnyPermission(item.anyPermissions);
  if (item.permission) return hasPermission(item.permission);
  return true;
}

/** Nav groups with items the actor may open; empty groups removed. Route guards still enforce access. */
export function useNavItemFilter() {
  const { actorType } = useAuth();
  const { hasPermission, hasAnyPermission, isAdmin } = usePermission();

  return useCallback(
    (item) => navItemVisible(item, { hasPermission, hasAnyPermission, isAdmin, actorType }),
    [hasPermission, hasAnyPermission, isAdmin, actorType]
  );
}

export function useVisibleNavGroups() {
  const groups = useNavGroups();
  const isVisible = useNavItemFilter();

  return useMemo(
    () =>
      groups
        .map((group) => ({ ...group, items: group.items.filter(isVisible) }))
        .filter((group) => group.items.length > 0),
    [groups, isVisible]
  );
}
