import { useState } from 'react';
import PageHeader from '@/components/common/PageHeader';
import { Textarea } from '@/components/forms';
import { resolveCopy } from '@/utils/helpers/copy';

function SupportPage() {
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const onSubmit = (event) => {
    event.preventDefault();
    if (!message.trim()) return;
    setSent(true);
    setMessage('');
  };

  return (
    <div className="page">
      <PageHeader title="support.title" subtitle="support.pageSubtitle" />
      <section className="page__section card">
        <p className="page__lead">{resolveCopy('support.pageBody')}</p>
        {sent ? (
          <p className="form-success" role="status">
            {resolveCopy('support.sent')}
          </p>
        ) : null}
        <form className="form" onSubmit={onSubmit}>
          <Textarea
            id="support-message"
            label={resolveCopy('support.placeholder')}
            value={message}
            onChange={(event) => {
              setSent(false);
              setMessage(event.target.value);
            }}
            rows={5}
          />
          <div className="form__actions">
            <button type="submit" className="btn btn--primary">
              {resolveCopy('support.send')}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default SupportPage;
