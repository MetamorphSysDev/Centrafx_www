import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import { MOBILE_BOTTOM_NAV } from '@/app/constants/app-constants';
import NavIcon from '@/components/icons/NavIcon';
import MoreSheet from '@/components/layout/MoreSheet';
import { useNavItemFilter } from '@/hooks/useNavGroups';
import { resolveCopy } from '@/utils/helpers/copy';

function MobileBottomNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  const isVisible = useNavItemFilter();

  return (
    <>
      <nav className="mobile-bottom-nav" aria-label={resolveCopy('common.mobileNavigation')}>
        {MOBILE_BOTTOM_NAV.filter(isVisible).map((item) =>
          item.action === 'more' ? (
            <button
              key="more"
              type="button"
              className={clsx('mobile-bottom-nav__item', moreOpen && 'mobile-bottom-nav__item--active')}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
            >
              <NavIcon name={item.icon} />
              <span>{resolveCopy(item.labelKey)}</span>
            </button>
          ) : (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                clsx('mobile-bottom-nav__item', isActive && 'mobile-bottom-nav__item--active')
              }
            >
              <NavIcon name={item.icon} />
              <span>{resolveCopy(item.labelKey)}</span>
            </NavLink>
          )
        )}
      </nav>
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </>
  );
}

export default MobileBottomNav;
