import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { NavLink, useLocation } from 'react-router-dom';
import { useVisibleNavGroups } from '@/hooks/useNavGroups';
import NavIcon from '@/components/icons/NavIcon';
import BrandMark from '@/components/brand/BrandMark';
import { findActiveNavItem } from '@/utils/nav/findActiveNavItem';
import { resolveCopy } from '@/utils/helpers/copy';

/** Dock labels for nav items whose full label does not fit the 88px rail. */
const SHORT_LABELS = {
  'nav.calendar': 'nav.short.calendar',
  'nav.announcements': 'nav.short.announcements',
  'nav.systemNotifications': 'nav.short.systemNotifications',
  'nav.subscriptions': 'nav.short.subscriptions',
  'nav.supportInbox': 'nav.short.supportInbox',
  'nav.invitations': 'nav.short.invitations',
  'nav.myClients': 'nav.short.myClients',
  'nav.signalsDesk': 'nav.short.signalsDesk',
  'nav.ibChat': 'nav.short.ibCommunity',
  'nav.ibSupport': 'nav.short.ibSupport',
};

function Sidebar({ isOpen, onClose, expanded, onToggleExpanded }) {
  const groups = useVisibleNavGroups();
  const { pathname } = useLocation();
  const activePath = findActiveNavItem(groups, pathname)?.path ?? null;
  const navRef = useRef(null);
  const isDock = !expanded && !isOpen;

  useEffect(() => {
    navRef.current?.querySelector('.sidebar__link--active')?.scrollIntoView({ block: 'nearest' });
  }, [activePath]);

  return (
    <>
      <div
        className={clsx('sidebar-backdrop', isOpen && 'sidebar-backdrop--visible')}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={clsx('sidebar', isOpen && 'sidebar--open', expanded && 'sidebar--expanded')}
      >
        <div className="sidebar__brand">
          <div className="sidebar__masthead">
            <BrandMark className="sidebar__brand-mark" compact={!(expanded || isOpen)} />
          </div>
          {isOpen ? (
            <button
              type="button"
              className="sidebar__close"
              onClick={onClose}
              aria-label={resolveCopy('common.closeMenu')}
            >
              <span aria-hidden="true">×</span>
            </button>
          ) : (
            <button
              type="button"
              className="sidebar__collapse"
              onClick={onToggleExpanded}
              aria-label={resolveCopy(expanded ? 'common.collapseMenu' : 'common.expandMenu')}
              title={resolveCopy(expanded ? 'common.collapseMenu' : 'common.expandMenu')}
            >
              <span className="tk-arrow" aria-hidden="true">{expanded ? '‹' : '›'}</span>
            </button>
          )}
        </div>

        <nav className="sidebar__nav" ref={navRef} aria-label={resolveCopy('common.mainNavigation')}>
          {groups.map((group) => (
            <SidebarNavGroup
              key={group.titleKey}
              group={group}
              activePath={activePath}
              isDock={isDock}
              onNavigate={onClose}
            />
          ))}
        </nav>
      </aside>
    </>
  );
}

function SidebarNavGroup({ group, activePath, isDock, onNavigate }) {
  return (
    <div className="sidebar__group">
      <p className="sidebar__group-title">{resolveCopy(group.titleKey)}</p>
      <ul className="sidebar__list">
        {group.items.map((item) => {
          const isActive = item.path === activePath;
          const label = resolveCopy(item.labelKey);
          const shortKey = SHORT_LABELS[item.labelKey];
          const visibleLabel = isDock && shortKey ? resolveCopy(shortKey) : label;
          return (
            <li key={`${item.path}-${item.labelKey}`}>
              <NavLink
                to={item.path}
                end={item.end}
                className={clsx('sidebar__link', isActive && 'sidebar__link--active')}
                aria-current={isActive ? 'page' : undefined}
                aria-label={visibleLabel !== label ? label : undefined}
                title={isDock ? label : undefined}
                onClick={onNavigate}
              >
                <NavIcon name={item.icon} />
                <span className="sidebar__link-label">{visibleLabel}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default Sidebar;
