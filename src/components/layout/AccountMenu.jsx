import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import clsx from 'clsx';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { authLogout } from '@/store/features/auth/authSlice';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';
import NavIcon from '@/components/icons/NavIcon';
import { actorFullName, actorInitials } from '@/utils/helpers/actorName';

const ROLES_WITH_LABELS = new Set(['ib', 'client', 'admin', 'staff', 'signal_provider']);

function roleCaption(role) {
  if (ROLES_WITH_LABELS.has(role)) return resolveCopy(`users.role.${role}`);
  const text = String(role).replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function AccountMenu() {
  const { actor, actorType } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const name = actorFullName(actor) || resolveCopy('main.traderFallback');
  const role = roleCaption(actorType || actor?.primary_role || 'client');

  return (
    <div className={clsx('account-menu', open && 'is-open')} ref={rootRef}>
      <button
        type="button"
        className="account-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${resolveCopy('account.menu')}: ${name}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="account-menu__avatar" aria-hidden="true">{actorInitials(actor)}</span>
        <span className="account-menu__meta" aria-hidden="true">
          <strong>{name}</strong>
          <span>{role}</span>
        </span>
      </button>

      <div className="account-menu__panel" role="menu">
        <div className="account-menu__head">
          <strong>{name}</strong>
          <span>{actor?.email || role}</span>
        </div>
        <Link to={ROUTES.SUPPORT} role="menuitem" onClick={() => setOpen(false)}>
          <NavIcon name="support" />
          {resolveCopy('nav.support')}
        </Link>
        <Link to={ROUTES.SETTINGS} role="menuitem" onClick={() => setOpen(false)}>
          <NavIcon name="settings" />
          {resolveCopy('nav.settings')}
        </Link>
        <button type="button" role="menuitem" onClick={toggleTheme}>
          <span className="nav-icon" aria-hidden="true">{isLight ? '☾' : '☀'}</span>
          {resolveCopy(isLight ? 'theme.toDark' : 'theme.toLight')}
        </button>
        <div className="account-menu__sep" />
        <button
          type="button"
          className="danger"
          role="menuitem"
          onClick={async () => {
            setOpen(false);
            await dispatch(authLogout());
          }}
        >
          <NavIcon name="logout" />
          {resolveCopy('nav.signOut')}
        </button>
      </div>
    </div>
  );
}

export default AccountMenu;
