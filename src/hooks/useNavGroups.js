import { useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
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
