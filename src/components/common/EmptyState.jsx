import emptyStateImage from '@/assets/images/empty-state.jpg';
import { resolveCopy } from '@/utils/helpers/copy';

function EmptyState({
  title = 'common.noRecords',
  description = null,
  action = null,
  compact = false,
}) {
  return (
    <div className={`empty-state${compact ? ' empty-state--compact' : ''}`}>
      <img
        className="empty-state__image"
        src={emptyStateImage}
        alt=""
        width={compact ? 72 : 120}
        height={compact ? 72 : 120}
      />
      <h3 className="empty-state__title">{resolveCopy(title)}</h3>
      {description ? <p className="empty-state__body">{resolveCopy(description)}</p> : null}
      {action}
    </div>
  );
}

export default EmptyState;
