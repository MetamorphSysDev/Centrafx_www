import clsx from 'clsx';
import { formatBeirutTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

/** Seen-only acknowledgement. Never places, copies or closes a trade. */
export function GotIt({ receipt, acking, onAck, sticky = false, error = null }) {
  const done = receipt?.viewer_acknowledged;
  return (
    <div className={clsx('tk-gotit', sticky && 'tk-gotit--sticky', done && 'tk-gotit--done')}>
      <button type="button" className="tk-btn tk-btn--primary tk-gotit__btn" onClick={onAck} disabled={done || acking} aria-live="polite">
        <span aria-hidden="true">✓</span>
        {resolveCopy(done ? 'tk.gotit.done' : acking ? 'tk.gotit.saving' : 'tk.gotit.action')}
        {done && receipt.viewer_acknowledged_at ? (
          <time className="tk-gotit__at" dateTime={receipt.viewer_acknowledged_at}>
            {formatBeirutTime(receipt.viewer_acknowledged_at)}
          </time>
        ) : null}
      </button>
      <p className="tk-gotit__note">{resolveCopy('tk.gotit.note')}</p>
      {error && !done ? (
        <p className="tk-alert tk-alert--danger" role="alert">
          {resolveCopy(error)}
        </p>
      ) : null}
    </div>
  );
}

export function Receipt({ receipt }) {
  if (!receipt || !receipt.recipients) return null;
  return (
    <div className="tk-receipt">
      <p className="tk-receipt__line">
        <strong className="tnum">{receipt.recipients}</strong> {resolveCopy('tk.receipt.recipients')}
        <span aria-hidden="true"> · </span>
        <strong className="tnum">{receipt.acknowledged}</strong> {resolveCopy('tk.receipt.gotIt')}
      </p>
      <p className="tk-muted tk-small">{resolveCopy('tk.receipt.private')}</p>
    </div>
  );
}
