import clsx from 'clsx';
import { useId } from 'react';
import FormField, { fieldAriaProps } from './FormField';

function DateInput({
  label,
  name,
  value,
  onChange,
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
      <input
        {...fieldAriaProps(controlId, { error, helpText })}
        type="date"
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className={clsx('form-input')}
        {...props}
      />
    </FormField>
  );
}

export default DateInput;