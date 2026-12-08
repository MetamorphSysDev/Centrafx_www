import clsx from 'clsx';
import { useId } from 'react';
import FormField, { fieldAriaProps } from './FormField';
import { resolveCopy } from '@/utils/helpers/copy';

function SelectField({
  label,
  name,
  value,
  onChange,
  options = [],
  required = false,
  disabled = false,
  error,
  helpText,
  className = '',
  placeholder,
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
      <label className="desk-select form-select-wrap">
        <select
          {...fieldAriaProps(controlId, { error, helpText })}
          id={controlId}
          aria-label={label ? resolveCopy(label) : undefined}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          disabled={disabled}
          className={clsx('form-select')}
          {...props}
        >
          {placeholder ? <option value="">{resolveCopy(placeholder)}</option> : null}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.labelKey ? resolveCopy(opt.labelKey) : opt.label}
            </option>
          ))}
        </select>
      </label>
    </FormField>
  );
}

export default SelectField;