import clsx from 'clsx';
import { resolveCopy } from '@/utils/helpers/copy';

export function fieldAriaProps(id, { error, helpText } = {}) {
  const describedBy = [];
  if (helpText) describedBy.push(`${id}-help`);
  if (error) describedBy.push(`${id}-error`);
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy.length ? describedBy.join(' ') : undefined,
  };
}

function FormField({
  label,
  htmlFor,
  required = false,
  error,
  helpText,
  className = '',
  labelAside = null,
  hideRequiredMark = false,
  children,
}) {
  const labelText = label ? resolveCopy(label) : null;

  return (
    <div className={clsx('form-field', error && 'form-field--error', className)}>
      {labelText ? (
        <FormLabelRow
          htmlFor={htmlFor}
          labelText={labelText}
          required={required}
          hideRequiredMark={hideRequiredMark}
          labelAside={labelAside}
        />
      ) : null}
      {children}
      {helpText ? (
        <p className="form-field__help" id={`${htmlFor}-help`}>
          {resolveCopy(helpText)}
        </p>
      ) : null}
      {error ? (
        <p className="form-field__error" id={`${htmlFor}-error`} role="alert">
          {resolveCopy(error)}
        </p>
      ) : null}
    </div>
  );
}

function FormLabelRow({ htmlFor, labelText, required, hideRequiredMark, labelAside }) {
  return (
    <div className="form-field__label-row">
      <label className="form-field__label" htmlFor={htmlFor}>
        {labelText}
        {required && !hideRequiredMark ? <span className="form-field__required">*</span> : null}
      </label>
      {labelAside}
    </div>
  );
}

export default FormField;