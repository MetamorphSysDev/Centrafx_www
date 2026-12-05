import clsx from 'clsx';
import { useId } from 'react';
import { resolveCopy } from '@/utils/helpers/copy';

function Toggle({ label, checked, onChange, name, disabled = false, className = '' }) {
  const id = useId();
  const labelText = label ? resolveCopy(label) : null;

  return (
    <label className={clsx('form-toggle', className)} htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        name={name}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <span className="form-toggle__track" aria-hidden="true" />
      {labelText ? <span className="form-toggle__label">{labelText}</span> : null}
    </label>
  );
}

export default Toggle;