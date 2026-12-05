import clsx from 'clsx';
import { useId } from 'react';
import FormField, { fieldAriaProps } from './FormField';
import { resolveCopy } from '@/utils/helpers/copy';

function Textarea({
  label,
  name,
  value,
  onChange,
  placeholder,
  rows = 4,
  required = false,
  disabled = false,
  error,
  helpText,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const controlId = props.id || generatedId;

  return (
    <FormField
      htmlFor={controlId}
      label={label}
      required={required}
      error={error}
      helpText={helpText}
      className={className}
    >
      <textarea
        {...fieldAriaProps(controlId, { error, helpText })}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder ? resolveCopy(placeholder) : undefined}
        rows={rows}
        required={required}
        disabled={disabled}
        className={clsx('form-textarea')}
        {...props}
      />
    </FormField>
  );
}

export default Textarea;