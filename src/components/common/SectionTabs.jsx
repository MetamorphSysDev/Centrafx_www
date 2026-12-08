import clsx from 'clsx';
import { NavLink } from 'react-router-dom';
import { resolveCopy } from '@/utils/helpers/copy';

/** Route-backed sub-tabs, e.g. News → Breaking news / Economic calendar. */
function SectionTabs({ tabs, labelKey, className }) {
  return (
    <nav className={clsx('section-tabs', className)} aria-label={resolveCopy(labelKey)}>
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end
          className={({ isActive }) => clsx('section-tabs__item', isActive && 'section-tabs__item--active')}
        >
          {resolveCopy(tab.labelKey)}
        </NavLink>
      ))}
    </nav>
  );
}

export default SectionTabs;
