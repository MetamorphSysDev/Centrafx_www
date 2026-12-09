import { useState } from 'react';
import clsx from 'clsx';
import CopyField from '@/components/clients/CopyField';
import { formatBeirutDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EMPTY = { firstName: '', lastName: '', email: '', note: '' };
const STEPS = ['details', 'review', 'sent'];

function validate(form) {
  const errors = {};
  if (!form.firstName.trim()) errors.firstName = 'tk.invite.err.firstName';
  if (!EMAIL_RE.test(form.email.trim())) errors.email = 'tk.invite.err.email';
  if (form.note.length > 280) errors.note = 'tk.invite.err.note';
  return errors;
}

function Field({ id, label, error, optional, children, help }) {
  return (
    <div className={clsx('tk-field', error && 'tk-field--error')}>
      <label htmlFor={id} className="tk-field__label">
        {resolveCopy(label)}
        {optional ? <span className="tk-muted"> · {resolveCopy('tk.invite.optional')}</span> : null}
      </label>
      {children}
      {error ? (
        <p className="tk-field__error" id={`${id}-err`} role="alert">{resolveCopy(error)}</p>
      ) : help ? (
        <p className="tk-field__help" id={`${id}-help`}>{resolveCopy(help)}</p>
      ) : null}
    </div>
  );
}

/**
 * New client = invitation (spec §05): details → review → sent with a one-time link to share.
 * The client creates their own password; the IB never handles it.
 */
function InviteClientPanel({ circleName, onCreate, onClose }) {
  const [step, setStep] = useState('details');
  const [form, setForm] = useState(EMPTY);
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [result, setResult] = useState(null);

  const errors = touched ? validate(form) : {};
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const name = [form.firstName.trim(), form.lastName.trim()].filter(Boolean).join(' ');

  const toReview = (e) => {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(validate(form)).length) return;
    setStep('review');
  };

  const send = async () => {
    setSending(true);
    setServerError(null);
    const res = await onCreate({ ...form, email: form.email.trim().toLowerCase() });
    setSending(false);
    if (!res.ok) {
      setServerError(res.error || 'tk.invite.err.generic');
      return;
    }
    setResult(res.data);
    setStep('sent');
  };

  const again = () => {
    setForm(EMPTY);
    setTouched(false);
    setResult(null);
    setStep('details');
  };

  return (
    <section className="tk-panel tk-invite" aria-labelledby="tk-invite-title">
      <header className="tk-invite__head">
        <h2 id="tk-invite-title" className="tk-invite__title">{resolveCopy('tk.invite.title')}</h2>
        {onClose ? (
          <button type="button" className="tk-icon-btn" onClick={onClose} aria-label={resolveCopy('common.close')}>
            <span aria-hidden="true">×</span>
          </button>
        ) : null}
      </header>
      <ol className="tk-steps" aria-label={resolveCopy('tk.invite.progress')}>
        {STEPS.map((id, index) => (
          <li
            key={id}
            className={clsx('tk-steps__item', step === id && 'tk-steps__item--current', STEPS.indexOf(step) > index && 'tk-steps__item--done')}
            aria-current={step === id ? 'step' : undefined}
          >
            <span className="tk-steps__n">{index + 1}</span>
            {resolveCopy(`tk.invite.step.${id}`)}
          </li>
        ))}
      </ol>

      {step === 'details' ? (
        <form className="tk-form" onSubmit={toReview} noValidate>
          <div className="tk-form__row">
            <Field id="inv-first" label="auth.firstName" error={errors.firstName}>
              <input id="inv-first" className="tk-input" value={form.firstName} onChange={set('firstName')} autoComplete="off" aria-invalid={!!errors.firstName} aria-describedby={errors.firstName ? 'inv-first-err' : undefined} />
            </Field>
            <Field id="inv-last" label="auth.lastName" optional>
              <input id="inv-last" className="tk-input" value={form.lastName} onChange={set('lastName')} autoComplete="off" />
            </Field>
          </div>
          <Field id="inv-email" label="common.email" error={errors.email} help="tk.invite.emailHelp">
            <input id="inv-email" className="tk-input" type="email" inputMode="email" value={form.email} onChange={set('email')} autoComplete="off" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'inv-email-err' : 'inv-email-help'} />
          </Field>
          <Field id="inv-note" label="tk.invite.note" optional error={errors.note} help="tk.invite.noteHelp">
            <textarea id="inv-note" className="tk-input tk-input--area" rows={3} value={form.note} onChange={set('note')} maxLength={300} />
          </Field>
          <div className="tk-form__actions">
            <button type="submit" className="tk-btn tk-btn--primary">{resolveCopy('tk.invite.continue')}</button>
          </div>
        </form>
      ) : null}

      {step === 'review' ? (
        <div className="tk-form">
          <dl className="tk-summary">
            <div><dt>{resolveCopy('tk.invite.client')}</dt><dd>{name}</dd></div>
            <div><dt>{resolveCopy('common.email')}</dt><dd>{form.email.trim()}</dd></div>
            <div><dt>{resolveCopy('tk.invite.joins')}</dt><dd>{circleName || resolveCopy('tk.invite.yourCircle')}</dd></div>
            {form.note.trim() ? <div><dt>{resolveCopy('tk.invite.note')}</dt><dd>{form.note.trim()}</dd></div> : null}
          </dl>
          <div className="tk-callout">
            <p className="tk-eyebrow">{resolveCopy('tk.invite.whatHappens')}</p>
            <ul className="tk-bullets">
              <li>{resolveCopy('tk.invite.what1')}</li>
              <li>{resolveCopy('tk.invite.what2')}</li>
              <li>{resolveCopy('tk.invite.what3')}</li>
            </ul>
          </div>
          {serverError ? <p className="tk-alert tk-alert--danger" role="alert">{resolveCopy(serverError)}</p> : null}
          <div className="tk-form__actions">
            <button type="button" className="tk-btn tk-btn--outline" onClick={() => setStep('details')} disabled={sending}>
              {resolveCopy('tk.invite.edit')}
            </button>
            <button type="button" className="tk-btn tk-btn--primary" onClick={send} disabled={sending}>
              {resolveCopy(sending ? 'tk.invite.sending' : 'tk.invite.send')}
            </button>
          </div>
        </div>
      ) : null}

      {step === 'sent' && result ? (
        <div className="tk-form" aria-live="polite">
          <p className={clsx('tk-alert', result.email_sent ? 'tk-alert--ok' : 'tk-alert--warn')}>
            {resolveCopy(result.email_sent ? 'tk.invite.sentEmail' : 'tk.invite.sentNoEmail', { email: result.email })}
          </p>
          {result.register_url ? <CopyField label={resolveCopy('tk.invite.link')} value={result.register_url} /> : null}
          <p className="tk-muted tk-small">
            {resolveCopy('tk.invite.expires', { at: formatBeirutDateTime(result.expires_at) })}
          </p>
          <div className="tk-form__actions">
            <button type="button" className="tk-btn tk-btn--outline" onClick={again}>{resolveCopy('tk.invite.another')}</button>
            {onClose ? <button type="button" className="tk-btn tk-btn--primary" onClick={onClose}>{resolveCopy('tk.invite.done')}</button> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default InviteClientPanel;
