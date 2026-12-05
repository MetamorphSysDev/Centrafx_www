import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import { MOBILE_BOTTOM_NAV } from '@/app/constants/app-constants';
import NavIcon from '@/components/icons/NavIcon';
import { resolveCopy } from '@/utils/helpers/copy';

function MobileBottomNav() {
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {MOBILE_BOTTOM_NAV.map((item) => (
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
      ))}
    </nav>
  );
}

export default MobileBottomNav;