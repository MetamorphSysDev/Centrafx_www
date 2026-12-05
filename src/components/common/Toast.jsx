import { useEffect } from 'react';
import clsx from 'clsx';
import { TOAST_DURATION_MS } from '@/app/constants/ui-constants';
import { resolveCopy } from '@/utils/helpers/copy';

function Toast({ message, type = 'success', onDismiss }) {
  const text = resolveCopy(message);

  useEffect(() => {
    const timer = setTimeout(() => onDismiss?.(), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div className={clsx('toast', `toast--${type}`)} role="status">
      <span>{text}</span>
      <button type="button" className="toast__close" onClick={onDismiss} aria-label={resolveCopy('common.close')}>
        ×
      </button>
    </div>
  );
}

export default Toast;