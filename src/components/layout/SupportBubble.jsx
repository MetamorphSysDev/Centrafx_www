import { useState } from 'react';
import Button from '@/components/common/Button';
import { Textarea } from '@/components/forms';
import { resolveCopy } from '@/utils/helpers/copy';

function SupportBubble({ open, onOpenChange }) {
  const [message, setMessage] = useState('');

  return (
  <div className="support-bubble">
      {!open ? (
        <button
          type="button"
          className="support-bubble__trigger"
          onClick={() => onOpenChange?.(true)}
        >
          {resolveCopy('support.bubble')}
        </button>
      ) : (
        <SupportPanel
          message={message}
          setMessage={setMessage}
          onClose={() => onOpenChange?.(false)}
        />
      )}
    </div>
  );
}

function SupportPanel({ message, setMessage, onClose }) {
  return (
    <div className="support-bubble__panel" role="dialog" aria-label={resolveCopy('support.title')}>
      <header className="support-bubble__head">
        <strong>{resolveCopy('support.title')}</strong>
        <button type="button" className="support-bubble__close" onClick={onClose}>
          ×
        </button>
      </header>
      <Textarea
        label={null}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="support.placeholder"
        rows={4}
      />
      <Button variant="primary" block>
        common.submit
      </Button>
    </div>
  );
}

export default SupportBubble;