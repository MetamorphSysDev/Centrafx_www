import { NavLink } from 'react-router-dom';
import Modal from '@/components/common/Modal';
import NavIcon from '@/components/icons/NavIcon';
import { useVisibleNavGroups } from '@/hooks/useNavGroups';
import { MOBILE_BOTTOM_NAV, MOBILE_MORE_EXTRAS } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

const TAB_PATHS = new Set(MOBILE_BOTTOM_NAV.filter((item) => item.path).map((item) => item.path));

/** Mobile "More" tab: every destination not already in the tab bar, grouped as in the sidebar. */
function MoreSheet({ open, onClose }) {
  const groups = useVisibleNavGroups();
  const sections = [
    ...groups.map((group) => ({ ...group, items: group.items.filter((item) => !TAB_PATHS.has(item.path)) })),
    { titleKey: 'nav.group.account', items: MOBILE_MORE_EXTRAS },
  ].filter((group) => group.items.length > 0);

  return (
    <Modal open={open} onClose={onClose} title="nav.moreSheet" size="sheet">
      <nav className="more-sheet" aria-label={resolveCopy('nav.moreSheet')}>
        {sections.map((group) => (
          <section key={group.titleKey} className="more-sheet__group">
            <h3 className="more-sheet__title">{resolveCopy(group.titleKey)}</h3>
            <ul className="more-sheet__grid">
              {group.items.map((item) => (
                <li key={item.path}>
                  <NavLink to={item.path} className="more-sheet__item" onClick={onClose}>
                    <NavIcon name={item.icon} />
                    <span>{resolveCopy(item.labelKey)}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </Modal>
  );
}

export default MoreSheet;
