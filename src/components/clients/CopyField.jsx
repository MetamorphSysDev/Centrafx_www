import { useState } from 'react';
import { resolveCopy } from '@/utils/helpers/copy';

/** Read-only value with a copy button and a polite confirmation. */
function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="tk-copy">
      <span className="tk-copy__label">{label}</span>
      <div className="tk-copy__row">
        <input className="tk-copy__value" readOnly value={value} onFocus={(e) => e.target.select()} aria-label={label} />
        <button type="button" className="tk-btn tk-btn--outline tk-btn--sm" onClick={copy}>
          {resolveCopy(copied ? 'tk.invite.copied' : 'tk.invite.copy')}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">{copied ? resolveCopy('tk.invite.copied') : ''}</span>
    </div>
  );
}

export default CopyField;
