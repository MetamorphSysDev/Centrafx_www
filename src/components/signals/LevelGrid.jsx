import clsx from 'clsx';
import { formatSignalPrice } from '@/utils/signals/normalizeSignal';
import { resolveCopy } from '@/utils/helpers/copy';

/**
 * Publisher levels as a grid of big tabular numbers. `notes` maps a level key to a small line under it
 * ({ text, tone }). Values are the publisher's, never live prices.
 * Take-profit slots keep their TP1/TP2/TP3 labels even when a middle slot is empty.
 */
function LevelGrid({ signal, notes = {}, size = 'lg' }) {
  if (!signal) return null;
  const slots = Array.isArray(signal.takeProfits) ? signal.takeProfits : [];
  const hasAnyTp = slots.some((value) => value !== null && value !== undefined);
  const tpSlots = hasAnyTp ? slots : [null];
  const levels = [
    { key: 'entry', label: resolveCopy('signals.entry'), value: signal.entry },
    { key: 'sl', label: resolveCopy('signals.level.stopLoss'), value: signal.stopLoss },
    ...tpSlots.map((value, index) => ({
      key: `tp${index + 1}`,
      label: resolveCopy(`tk.level.tp${index + 1}`),
      value,
    })),
  ];
  return (
    <dl className={clsx('level-grid', `level-grid--${size}`)}>
      {levels.map((level) => {
        const formatted = formatSignalPrice(level.value, signal.decimals);
        const note = notes[level.key];
        return (
          <div key={level.key} className="level-grid__cell">
            <dt>{level.label}</dt>
            <dd className={clsx(formatted === null && 'level-grid__unset')}>{formatted ?? resolveCopy('signals.notSet')}</dd>
            {note ? <p className={clsx('level-grid__note', note.tone && `level-grid__note--${note.tone}`)}>{note.text}</p> : null}
          </div>
        );
      })}
    </dl>
  );
}

export default LevelGrid;
