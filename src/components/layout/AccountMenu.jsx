import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import clsx from 'clsx';
import { useAuth } from '@/hooks/useAuth';
import { authLogout } from '@/store/features/auth/authSlice';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';
import NavIcon from '@/components/icons/NavIcon';

function initialsFromActor(actor) {
  const name = actor?.name || actor?.firstName || actor?.email || 'U';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name).slice(0, 2).toUpperCase();
}

function AccountMenu() {
  const { actor, actorType } = useAuth();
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

  const name = actor?.name || actor?.email || 'Trader';
  const role = actorType || actor?.primary_role || 'client';

  return (
    <div className={clsx('account-menu', open && 'is-open')} ref={rootRef}>
      <button
        type="button"
        className="account-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="account-menu__avatar">{initialsFromActor(actor)}</span>
        <span className="account-menu__meta">
          <strong>{name}</strong>
          <span>{String(role).replace(/_/g, ' ')}</span>
        </span>
      </button>

      <div className="account-menu__panel" role="menu">
        <Link to={ROUTES.SUPPORT} role="menuitem" onClick={() => setOpen(false)}>
          <NavIcon name="support" />
          {resolveCopy('nav.support')}
        </Link>
        <Link to={ROUTES.SETTINGS} role="menuitem" onClick={() => setOpen(false)}>
          <NavIcon name="settings" />
          {resolveCopy('nav.settings')}
        </Link>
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
