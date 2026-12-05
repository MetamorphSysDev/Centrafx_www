import clsx from 'clsx';
import { resolveCopy } from '@/utils/helpers/copy';

function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  block = false,
  iconOnly = false,
  className = '',
  onClick,
  ...props
}) {
  const content =
    typeof children === 'string' ? resolveCopy(children.trim()) : children;

  return (
    <button
      type={type}
      className={clsx(
        'btn',
        `btn-${variant}`,
        `btn-${size}`,
        {
          'btn--loading': loading,
          'btn--block': block,
          'btn--icon': iconOnly,
        },
        className
      )}
      disabled={disabled || loading}
      onClick={onClick}
      {...props}
    >
      {content}
    </button>
  );
}

export default Button;