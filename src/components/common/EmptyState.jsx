import { resolveCopy } from '@/utils/helpers/copy';

function EmptyState({ title = 'common.noRecords', description = null, action = null }) {
  return (
    <div className="empty-state">
      <h3 className="empty-state__title">{resolveCopy(title)}</h3>
      {description ? <p className="empty-state__body">{resolveCopy(description)}</p> : null}
      {action}
    </div>
  );
}

export default EmptyState;