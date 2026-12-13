import { useCallback, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { NavLink, useLocation } from 'react-router-dom';
import { useVisibleNavGroups } from '@/hooks/useNavGroups';
import NavIcon from '@/components/icons/NavIcon';
import BrandMark from '@/components/brand/BrandMark';
import { findActiveNavItem } from '@/utils/nav/findActiveNavItem';
import { resolveCopy } from '@/utils/helpers/copy';

function Sidebar({ isOpen, onClose, expanded, onToggleExpanded }) {
  const groups = useVisibleNavGroups();
  const { pathname } = useLocation();
  const activePath = findActiveNavItem(groups, pathname)?.path ?? null;
  const navRef = useRef(null);
  const isDock = !expanded && !isOpen;
  const [tip, setTip] = useState(null);

  // Collapsed rail: show the item's name beside it on hover or keyboard focus.
  const showTip = useCallback(
    (event) => {
      if (!isDock) return;
      const el = event.currentTarget;
      const label = el.getAttribute('data-tip');
      if (!label) return;
      const rect = el.getBoundingClientRect();
      setTip({ label, top: rect.top + rect.height / 2 });
    },
    [isDock]
  );
  const hideTip = useCallback(() => setTip(null), []);

  useEffect(() => {
    if (!isDock) setTip(null);
  }, [isDock]);

  useEffect(() => {
    navRef.current?.querySelector('.sidebar__link--active')?.scrollIntoView({ block: 'nearest' });
  }, [activePath]);

  // "[" collapses or expands the sidebar, unless you are typing.
  useEffect(() => {
    const onKey = (event) => {
      const tag = event.target?.tagName;
      if (event.key !== '[' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;
      onToggleExpanded?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onToggleExpanded]);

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
          ) : null}
        </div>

        <nav className="sidebar__nav" ref={navRef} aria-label={resolveCopy('common.mainNavigation')}>
          {groups.map((group) => (
            <SidebarNavGroup
              key={group.titleKey}
              group={group}
              activePath={activePath}
              isDock={isDock}
              onNavigate={onClose}
              tipHandlers={{ onMouseEnter: showTip, onFocus: showTip, onMouseLeave: hideTip, onBlur: hideTip }}
            />
          ))}
        </nav>

        {!isOpen ? (
          <div className="sidebar__foot">
            <button
              type="button"
              className="sidebar__toggle"
              onClick={onToggleExpanded}
              aria-expanded={expanded}
              aria-keyshortcuts="["
              data-tip={isDock ? resolveCopy('common.expandMenu') : undefined}
              onMouseEnter={showTip}
              onFocus={showTip}
              onMouseLeave={hideTip}
              onBlur={hideTip}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true" className="sidebar__toggle-icon">
                <rect x="2.5" y="3.5" width="15" height="13" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M7.5 3.5v13" stroke="currentColor" strokeWidth="1.5" />
                <path d={expanded ? 'm13 8-2 2 2 2' : 'm11 8 2 2-2 2'} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sidebar__link-label">
                {resolveCopy(expanded ? 'common.collapseMenu' : 'common.expandMenu')}
              </span>
              <kbd className="sidebar__kbd" aria-hidden="true">[</kbd>
            </button>
          </div>
        ) : null}
      </aside>
      {tip ? (
        <div className="sidebar-tip" style={{ top: tip.top }} aria-hidden="true">
          {tip.label}
        </div>
      ) : null}
    </>
  );
}

function SidebarNavGroup({ group, activePath, isDock, onNavigate, tipHandlers }) {
  return (
    <div className="sidebar__group">
      <p className="sidebar__group-title">
        <span>{resolveCopy(group.titleKey)}</span>
      </p>
      <ul className="sidebar__list">
        {group.items.map((item) => {
          const isActive = item.path === activePath;
          const label = resolveCopy(item.labelKey);
          return (
            <li key={`${item.path}-${item.labelKey}`}>
              <NavLink
                to={item.path}
                end={item.end}
                className={clsx('sidebar__link', isActive && 'sidebar__link--active')}
                aria-current={isActive ? 'page' : undefined}
                data-tip={isDock ? label : undefined}
                {...tipHandlers}
                onClick={(event) => {
                  tipHandlers?.onMouseLeave?.();
                  onNavigate?.(event);
                }}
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

export default Sidebar;
