import clsx from 'clsx';
import { useId } from 'react';
import FormField, { fieldAriaProps } from './FormField';
import { resolveCopy } from '@/utils/helpers/copy';

function NumberInput({
  label,
  name,
  value,
  onChange,
  placeholder,
  min,
  max,
  step,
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
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder ? resolveCopy(placeholder) : undefined}
        min={min}
        max={max}
        step={step}
        required={required}
        disabled={disabled}
        className={clsx('form-input')}
        {...props}
      />
    </FormField>
  );
}

export default NumberInput;