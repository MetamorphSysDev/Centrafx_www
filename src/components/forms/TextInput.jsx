import clsx from 'clsx';
import { useId } from 'react';
import FormField, { fieldAriaProps } from './FormField';
import { resolveCopy } from '@/utils/helpers/copy';

function TextInput({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
  disabled = false,
  error,
  helpText,
  className = '',
  inputClassName = '',
  labelAside = null,
  hideRequiredMark = false,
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
      labelAside={labelAside}
      hideRequiredMark={hideRequiredMark}
    >
      <input
        {...fieldAriaProps(controlId, { error, helpText })}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder ? resolveCopy(placeholder) : undefined}
        required={required}
        disabled={disabled}
        className={clsx('form-input', inputClassName)}
        {...props}
      />
    </FormField>
  );
}

export default TextInput;