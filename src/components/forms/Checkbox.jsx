import clsx from 'clsx';
import { useId } from 'react';
import { resolveCopy } from '@/utils/helpers/copy';

function Checkbox({ label, checked, onChange, name, disabled = false, className = '' }) {
  const id = useId();
  const labelText = label ? resolveCopy(label) : null;

  return (
    <label className={clsx('form-checkbox', className)} htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        name={name}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      {labelText ? <span>{labelText}</span> : null}
    </label>
  );
}

export default Checkbox;