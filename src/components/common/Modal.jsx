import { useEffect, useId } from 'react';
import clsx from 'clsx';
import Button from '@/components/common/Button';
import { resolveCopy } from '@/utils/helpers/copy';

function Modal({ open, title, children, onClose, footer = null, size = 'md' }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    document.body.classList.add('modal-open');
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={clsx('modal__dialog', `modal__dialog--${size}`)} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="modal__header">
          <h2 className="modal__title" id={titleId}>{resolveCopy(title)}</h2>
          <Button variant="ghost" size="sm" iconOnly onClick={onClose} aria-label={resolveCopy('common.close')}>
            ×
          </Button>
        </header>
        <div className="modal__body">{children}</div>
        {footer ? <footer className="modal__footer">{footer}</footer> : null}
      </div>
    </div>
  );
}

export default Modal;