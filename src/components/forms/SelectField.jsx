import clsx from 'clsx';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import FormField from './FormField';
import { resolveCopy } from '@/utils/helpers/copy';

const optionLabel = (opt) => (opt.labelKey ? resolveCopy(opt.labelKey) : opt.label);

/**
 * Styled dropdown (button + listbox) that keeps the old SelectField API:
 * `options` [{value, label|labelKey, disabled?}], `placeholder` (copy key, selectable as the empty value),
 * and `onChange(event)` with `event.target.{name,value}` so existing handlers keep working.
 * Keyboard: Enter/Space/ArrowDown open; arrows move; Home/End; type-ahead; Enter selects; Escape closes.
 *
 * Pass `searchable` to turn the trigger into a combobox input. Typing calls `onSearchChange`
 * so the parent can fetch matching options. `searchValue` is the current query.
 */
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
  size = 'md',
  'aria-label': ariaLabel,
  id,
  hasMore = false,
  onLoadMore,
  loadingMore = false,
  loadMoreLabel = 'common.showMore',
  openSignal = 0,
  searchable = false,
  searchValue = '',
  onSearchChange,
  searchPlaceholder,
  emptyLabel = 'common.noMatches',
  loading = false,
}) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const listId = `${controlId}-list`;
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const typeahead = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [dropUp, setDropUp] = useState(false);

  const items = useMemo(() => {
    const list = options.map((opt) => ({ ...opt, value: String(opt.value), text: optionLabel(opt) }));
    if (searchable) return list;
    return placeholder ? [{ value: '', text: resolveCopy(placeholder), isPlaceholder: true }, ...list] : list;
  }, [options, placeholder, searchable]);
  const moreIndex = hasMore ? items.length : -1;
  const optionCount = items.length + (hasMore ? 1 : 0);
  const showStatus = searchable && (loading || (!loading && !items.length));
  const statusIndex = showStatus ? items.length + (hasMore ? 1 : 0) : -1;
  const focusCount = optionCount + (showStatus ? 1 : 0);

  const current = String(value ?? '');
  const selectedIndex = items.findIndex((item) => item.value === current);
  const selected = selectedIndex >= 0 ? items[selectedIndex] : null;
  const showPlaceholder = !selected || selected.isPlaceholder;
  const selectedText = selected && !selected.isPlaceholder ? selected.text : '';
  const closedText = selectedText || (placeholder ? resolveCopy(placeholder) : '');
  const openPlaceholder = resolveCopy(searchPlaceholder || placeholder || '');

  const closeList = useCallback(() => {
    setOpen(false);
    if (searchable && searchValue) onSearchChange?.('');
  }, [onSearchChange, searchValue, searchable]);

  const commit = useCallback(
    (item) => {
      if (!item || item.disabled || item.isStatus) return;
      closeList();
      if (item.value !== current) onChange?.({ target: { name, value: item.value }, currentTarget: { name, value: item.value } });
      (searchable ? inputRef.current : rootRef.current?.querySelector('button'))?.focus();
    },
    [closeList, current, name, onChange, searchable]
  );

  const openList = (index = selectedIndex) => {
    if (disabled) return;
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom;
      setDropUp(below < 240 && rect.top > below);
    }
    setOpen(true);
    setActive(index >= 0 ? index : 0);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDocDown = (event) => {
      if (!rootRef.current?.contains(event.target)) closeList();
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('touchstart', onDocDown);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('touchstart', onDocDown);
    };
  }, [open, closeList]);

  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  useEffect(() => {
    if (!openSignal || disabled) return;
    openList(hasMore ? items.length : Math.max(0, selectedIndex));
    if (searchable) inputRef.current?.focus();
    // Open only when the parent asks (for example after loading the next page).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSignal]);

  const move = (step) => {
    if (!focusCount) return;
    let next = active;
    for (let i = 0; i < focusCount; i += 1) {
      next = (next + step + focusCount) % focusCount;
      if (next === moreIndex || next === statusIndex || !items[next]?.disabled) break;
    }
    setActive(next);
  };

  const chooseActive = () => {
    if (hasMore && active === moreIndex) {
      if (!loadingMore) onLoadMore?.();
      return;
    }
    if (showStatus && active === statusIndex) return;
    commit(items[active]);
  };

  const onButtonKeyDown = (event) => {
    const { key } = event;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) {
        event.preventDefault();
        openList();
      }
      return;
    }
    if (key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeList(); return; }
    if (key === 'Tab') { closeList(); return; }
    if (key === 'ArrowDown') { event.preventDefault(); move(1); return; }
    if (key === 'ArrowUp') { event.preventDefault(); move(-1); return; }
    if (key === 'Home') { event.preventDefault(); setActive(0); return; }
    if (key === 'End') { event.preventDefault(); setActive(Math.max(0, optionCount - 1)); return; }
    if (key === 'Enter' || key === ' ') { event.preventDefault(); chooseActive(); return; }
    if (key.length === 1) {
      const now = Date.now();
      const t = typeahead.current;
      t.text = now - t.at > 700 ? key.toLowerCase() : t.text + key.toLowerCase();
      t.at = now;
      const hit = items.findIndex((item) => item.text.toLowerCase().startsWith(t.text));
      if (hit >= 0) setActive(hit);
    }
  };

  const onInputKeyDown = (event) => {
    const { key } = event;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter'].includes(key)) {
        event.preventDefault();
        openList();
      }
      return;
    }
    if (key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeList(); return; }
    if (key === 'Tab') { closeList(); return; }
    if (key === 'ArrowDown') { event.preventDefault(); move(1); return; }
    if (key === 'ArrowUp') { event.preventDefault(); move(-1); return; }
    if (key === 'Home' && !searchValue) { event.preventDefault(); setActive(0); return; }
    if (key === 'End' && !searchValue) { event.preventDefault(); setActive(Math.max(0, optionCount - 1)); return; }
    if (key === 'Enter') { event.preventDefault(); chooseActive(); }
  };

  const labelText = label ? resolveCopy(label) : ariaLabel || (placeholder ? resolveCopy(placeholder) : undefined);
  const valueText = selectedText || (placeholder ? resolveCopy(placeholder) : '');
  const triggerName = labelText && valueText ? `${labelText}: ${valueText}` : labelText || valueText || undefined;
  const describedBy = [helpText ? `${controlId}-help` : null, error ? `${controlId}-error` : null].filter(Boolean).join(' ') || undefined;

  const chevron = (
    <svg className="cfx-select__chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

  const list = open ? (
    <ul ref={listRef} id={listId} role="listbox" className="cfx-select__list" aria-label={labelText} tabIndex={-1}>
      {items.map((item, index) => (
        <li
          key={`${item.value}-${index}`}
          id={`${controlId}-opt-${index}`}
          data-index={index}
          role="option"
          aria-selected={item.value === current}
          aria-disabled={item.disabled || undefined}
          className={clsx(
            'cfx-select__option',
            index === active && 'is-active',
            item.value === current && 'is-selected',
            item.isPlaceholder && 'is-placeholder',
            item.disabled && 'is-disabled'
          )}
          onMouseEnter={() => setActive(index)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => commit(item)}
        >
          <span>{item.text}</span>
          {item.value === current && !item.isPlaceholder ? (
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="cfx-select__check">
              <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : null}
        </li>
      ))}
      {hasMore ? (
        <li
          id={`${controlId}-opt-${moreIndex}`}
          data-index={moreIndex}
          role="option"
          aria-selected={false}
          aria-disabled={loadingMore || undefined}
          className={clsx('cfx-select__option', 'cfx-select__more', moreIndex === active && 'is-active')}
          onMouseEnter={() => setActive(moreIndex)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => { if (!loadingMore) onLoadMore?.(); }}
        >
          <span>{loadingMore ? resolveCopy('common.loading') : resolveCopy(loadMoreLabel)}</span>
        </li>
      ) : null}
      {showStatus ? (
        <li
          id={`${controlId}-opt-${statusIndex}`}
          data-index={statusIndex}
          role="option"
          aria-selected={false}
          aria-disabled="true"
          className={clsx('cfx-select__option', 'cfx-select__status', statusIndex === active && 'is-active')}
        >
          <span>{loading ? resolveCopy('common.loading') : resolveCopy(emptyLabel)}</span>
        </li>
      ) : null}
    </ul>
  ) : null;

  const hiddenValue = name ? (
    <input
      type="text"
      name={name}
      value={current}
      required={required}
      tabIndex={-1}
      aria-hidden="true"
      className="sr-only"
      onChange={() => {}}
      onFocus={(event) => {
        event.target.blur();
        (searchable ? inputRef.current : rootRef.current?.querySelector('button'))?.focus();
      }}
    />
  ) : null;

  const control = searchable ? (
    <div
      ref={rootRef}
      className={clsx('cfx-select', 'cfx-select--searchable', `cfx-select--${size}`, open && 'is-open', open && dropUp && 'is-up', disabled && 'is-disabled')}
    >
      <div className="cfx-select__trigger">
        <input
          ref={inputRef}
          id={controlId}
          type="text"
          role="combobox"
          className="cfx-select__input"
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={triggerName}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy}
          aria-activedescendant={open && active >= 0 ? `${controlId}-opt-${active}` : undefined}
          disabled={disabled}
          placeholder={open ? openPlaceholder : closedText}
          value={open ? searchValue : selectedText}
          onFocus={() => { if (!open) openList(); }}
          onMouseDown={() => { if (!open) openList(); }}
          onChange={(event) => {
            if (!open) openList();
            onSearchChange?.(event.target.value);
            setActive(0);
          }}
          onKeyDown={onInputKeyDown}
        />
        <button
          type="button"
          className="cfx-select__toggle"
          tabIndex={-1}
          aria-hidden="true"
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (open) closeList();
            else {
              openList();
              inputRef.current?.focus();
            }
          }}
        >
          {chevron}
        </button>
      </div>
      {list}
      {hiddenValue}
    </div>
  ) : (
    <div ref={rootRef} className={clsx('cfx-select', `cfx-select--${size}`, open && 'is-open', open && dropUp && 'is-up', disabled && 'is-disabled')}>
      <button
        id={controlId}
        type="button"
        role="combobox"
        className="cfx-select__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={triggerName}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy}
        aria-activedescendant={open && active >= 0 ? `${controlId}-opt-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? closeList() : openList())}
        onKeyDown={onButtonKeyDown}
      >
        <span className={clsx('cfx-select__value', showPlaceholder && 'is-placeholder')}>
          {selected ? selected.text : placeholder ? resolveCopy(placeholder) : ' '}
        </span>
        {chevron}
      </button>
      {list}
      {hiddenValue}
    </div>
  );

  if (!label && !helpText && !error) return <div className={clsx('cfx-select-field', className)}>{control}</div>;

  return (
    <FormField htmlFor={controlId} label={label} required={required} error={error} helpText={helpText} className={className}>
      {control}
    </FormField>
  );
}

export default SelectField;
