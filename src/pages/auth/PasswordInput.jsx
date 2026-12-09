import { useId, useState } from 'react';
import FormField, { fieldAriaProps } from '@/components/forms/FormField';
import { resolveCopy } from '@/utils/helpers/copy';

function PasswordInput({
  label,
  name,
  value,
  onChange,
  autoComplete,
  required = false,
  hideRequiredMark = false,
  error,
  helpText,
  minLength,
}) {
  const controlId = useId();
  const [visible, setVisible] = useState(false);

  return (
    <FormField
      htmlFor={controlId}
      label={label}
      required={required}
      hideRequiredMark={hideRequiredMark}
      error={error}
      helpText={helpText}
    >
      <div className="auth-password">
        <input
          {...fieldAriaProps(controlId, { error, helpText })}
          type={visible ? 'text' : 'password'}
          name={name}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          className="form-input auth-password__input"
        />
        <button
          type="button"
          className="auth-password__toggle"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={resolveCopy(visible ? 'auth.hidePasswordLabel' : 'auth.showPasswordLabel')}
          aria-pressed={visible}
        >
          {resolveCopy(visible ? 'auth.hidePassword' : 'auth.showPassword')}
        </button>
      </div>
    </FormField>
  );
}

export default PasswordInput;
