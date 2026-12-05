import clsx from 'clsx';
import { resolveCopy } from '@/utils/helpers/copy';

function Alert({ children, variant = 'info', className = '' }) {
  const content = typeof children === 'string' ? resolveCopy(children) : children;

  return (
    <div className={clsx('alert', `alert--${variant}`, className)} role="alert">
      {content}
    </div>
  );
}

export default Alert;