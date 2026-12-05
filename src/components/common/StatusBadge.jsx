import clsx from 'clsx';
import { resolveCopy } from '@/utils/helpers/copy';

function StatusBadge({ status, label = null }) {
  const key = label || `status.${status}`;
  const text = resolveCopy(key);

  return <span className={clsx('status-badge', `status-badge--${status}`)}>{text}</span>;
}

export default StatusBadge;