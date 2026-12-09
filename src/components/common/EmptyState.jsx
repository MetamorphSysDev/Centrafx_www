import { resolveCopy } from '@/utils/helpers/copy';

function EmptyState({
  title = 'common.noRecords',
  description = null,
  action = null,
  icon = null,
  compact = false,
}) {
  return (
    <div className={`empty-state${compact ? ' empty-state--compact' : ''}`}>
      {icon ? <span className="empty-state__icon" aria-hidden="true">{icon}</span> : null}
      <h3 className="empty-state__title">{resolveCopy(title)}</h3>
      {description ? <p className="empty-state__body">{resolveCopy(description)}</p> : null}
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  );
}

export default EmptyState;
