import { useEffect, useRef, useState } from 'react';
import Button from '@/components/common/Button';
import { resolveCopy } from '@/utils/helpers/copy';

function RowActionsMenu({ actions = [], row }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  if (!actions.length) return null;

  if (actions.length === 1) {
    const action = actions[0];
    return (
      <button
        type="button"
        className="btn--ghost btn--sm"
        onClick={(event) => {
          event.stopPropagation();
          action.onClick?.(row);
        }}
      >
        {resolveCopy(action.label)}
      </button>
    );
  }

  return (
    <div className="row-actions" ref={ref}>
      <Button
        variant="ghost"
        size="sm"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        common.actions
      </Button>
      {open ? (
        <div className="row-actions__menu" role="menu">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              className="row-actions__item"
              role="menuitem"
              onClick={(event) => {
                event.stopPropagation();
                setOpen(false);
                action.onClick?.(row);
              }}
            >
              {resolveCopy(action.label)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default RowActionsMenu;
