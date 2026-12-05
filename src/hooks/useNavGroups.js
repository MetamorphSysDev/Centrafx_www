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
    if (isAdmin || actorType === 'admin' || actorType === 'staff') {
      return [...PLATFORM_NAV_GROUPS, ...ADMIN_NAV_GROUPS, ACCOUNT_NAV_GROUP];
    }
    if (actorType === 'ib' || actorType === 'signal_provider') {
      return [...PLATFORM_NAV_GROUPS, ...IB_NAV_GROUPS, ACCOUNT_NAV_GROUP];
    }
    return [...PLATFORM_NAV_GROUPS, ACCOUNT_NAV_GROUP];
  }, [actorType, isAdmin]);
}
