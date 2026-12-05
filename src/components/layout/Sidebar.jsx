import { useMemo } from 'react';
import clsx from 'clsx';
import { NavLink, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useNavGroups } from '@/hooks/useNavGroups';
import { usePermission } from '@/hooks/usePermission';
import NavIcon from '@/components/icons/NavIcon';
import { resolveCopy } from '@/utils/helpers/copy';
import { authLogout } from '@/store/features/auth/authSlice';
import logo from '@/assets/logo/centrafx-logo.jpg';
import { APP_NAME } from '@/app/constants/app-constants';

function navItemVisible(item, { hasPermission, hasAnyPermission, isAdmin }) {
  if (isAdmin) return true;
  if (item.anyPermissions?.length) {
    return hasAnyPermission(item.anyPermissions);
  }
  if (item.permission) {
    return hasPermission(item.permission);
  }
  return true;
}

function pathMatches(itemPath, pathname, end) {
  if (end) return pathname === itemPath;
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

function Sidebar({ isOpen, onClose, collapsed, onToggleCollapsed }) {
  const groups = useNavGroups();
  const { hasPermission, hasAnyPermission, isAdmin } = usePermission();
  const { pathname } = useLocation();
  const dispatch = useDispatch();
  const permissionCtx = { hasPermission, hasAnyPermission, isAdmin };

  const visibleNavItems = useMemo(() => {
    const items = [];
    for (const group of groups) {
      for (const item of group.items) {
        if (navItemVisible(item, permissionCtx)) {
          items.push(item);
        }
      }
    }
    return items;
  }, [groups, hasPermission, hasAnyPermission, isAdmin]);

  const activePath = useMemo(() => {
    let best = null;
    for (const item of visibleNavItems) {
      if (!pathMatches(item.path, pathname, item.end)) continue;
      if (!best || item.path.length > best.length) best = item.path;
    }
    return best;
  }, [visibleNavItems, pathname]);

  const signOut = async () => {
    await dispatch(authLogout());
    onClose?.();
  };

  return (
    <>
      <div
        className={clsx('sidebar-backdrop', isOpen && 'sidebar-backdrop--visible')}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={clsx('sidebar', isOpen && 'sidebar--open', collapsed && 'sidebar--collapsed')}>
        <div className="sidebar__brand">
          <img src={logo} alt={APP_NAME} className="sidebar__logo" />
          {!collapsed ? <span className="sidebar__name">{resolveCopy('brand.name')}</span> : null}
        </div>

        <nav className="sidebar__nav" aria-label="Main">
          {groups.map((group) => {
            const groupItems = group.items.filter((item) =>
              navItemVisible(item, permissionCtx)
            );
            if (groupItems.length === 0) return null;

            return (
              <SidebarNavGroup
                key={group.titleKey}
                group={group}
                items={groupItems}
                activePath={activePath}
                collapsed={collapsed}
                onNavigate={onClose}
              />
            );
          })}
        </nav>

        <SidebarFooter
          collapsed={collapsed}
          onToggleCollapsed={onToggleCollapsed}
          onSignOut={signOut}
        />
      </aside>
    </>
  );
}

function SidebarNavGroup({ group, items, activePath, collapsed, onNavigate }) {
  return (
    <div className="sidebar__group">
      <p className="sidebar__group-title">{resolveCopy(group.titleKey)}</p>
      <ul className="sidebar__list">
        {items.map((item) => {
          const isActive = item.path === activePath;
          const label = resolveCopy(item.labelKey);
          return (
            <li key={`${item.path}-${item.labelKey}`}>
              <NavLink
                to={item.path}
                end={item.end}
                className={clsx('sidebar__link', isActive && 'sidebar__link--active')}
                aria-current={isActive ? 'page' : undefined}
                title={collapsed ? label : undefined}
                onClick={onNavigate}
              >
                <NavIcon name={item.icon} />
                <span className="sidebar__link-label">{label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SidebarFooter({ collapsed, onToggleCollapsed, onSignOut }) {
  return (
    <div className="sidebar__footer">
      <button
        type="button"
        className="sidebar__collapse"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? '→' : '←'}
      </button>
      <button type="button" className="sidebar__signout" onClick={onSignOut}>
        {resolveCopy('nav.signOut')}
      </button>
    </div>
  );
}

export default Sidebar;