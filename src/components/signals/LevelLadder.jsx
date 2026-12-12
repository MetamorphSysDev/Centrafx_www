import clsx from 'clsx';
import { formatSignalPrice } from '@/utils/signals/normalizeSignal';
import { resolveCopy } from '@/utils/helpers/copy';

/**
 * A signal's levels drawn as a ladder: one rung per level, highest price at the top.
 * The rail between entry and the targets glows in the buy/profit colour, the stretch to the stop in the
 * sell/loss colour, so the shape of the trade reads at a glance. Each rung shows how far it sits from entry.
 * `notes` maps a level key (entry, sl, tp1..tp3) to { text, tone }, e.g. "Hit" or "Moved 14:05".
 * Values are the publisher's levels, never live prices.
 */
function LevelLadder({ signal, notes = {}, compact = false }) {
  if (!signal) return null;
  const entry = Number(signal.entry);
  const hasEntry = Number.isFinite(entry);
  const rungs = [
    { key: 'entry', label: resolveCopy('signals.entry'), value: signal.entry, kind: 'entry' },
    { key: 'sl', label: resolveCopy('signals.level.stopLoss'), value: signal.stopLoss, kind: 'sl' },
    ...(signal.takeProfits || []).map((value, index) => ({
      key: `tp${index + 1}`,
      label: resolveCopy(`tk.level.tp${index + 1}`),
      value,
      kind: 'tp',
    })),
  ].filter((rung) => rung.value !== null && rung.value !== undefined && Number.isFinite(Number(rung.value)));

  if (rungs.length < 2) return null;
  rungs.sort((a, b) => Number(b.value) - Number(a.value));

  const distance = (value) => {
    if (!hasEntry || entry === 0) return null;
    const pct = ((Number(value) - entry) / entry) * 100;
    const sign = pct > 0 ? '+' : pct < 0 ? '−' : '';
    return `${sign}${Math.abs(pct).toFixed(2)}%`;
  };

  return (
    <ol
      className={clsx('ladder', `ladder--${signal.side}`, compact && 'ladder--compact', !signal.isLive && 'ladder--settled')}
      aria-label={resolveCopy('tk.ladder.label', { instrument: signal.instrument || '' })}
    >
      {rungs.map((rung, index) => {
        // The rail runs from this rung down to the next: red when it leads to or from the stop, green otherwise.
        const next = rungs[index + 1];
        const segment = !next ? null : rung.kind === 'sl' || next.kind === 'sl' ? 'risk' : 'profit';
        const note = notes[rung.key];
        return (
          <li
            key={rung.key}
            className={clsx(
              'ladder__rung',
              `ladder__rung--${rung.kind}`,
              segment && `ladder__rung--seg-${segment}`,
              note?.tone && `ladder__rung--${note.tone}`
            )}
          >
            <span className="ladder__mark" aria-hidden="true" />
            <span className="ladder__label">{rung.label}</span>
            <span className="ladder__price">{formatSignalPrice(rung.value, signal.decimals)}</span>
            <span className="ladder__dist">
              {note ? <span className={clsx('ladder__note', note.tone && `ladder__note--${note.tone}`)}>{note.text}</span> : null}
              {rung.kind !== 'entry' ? distance(rung.value) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default LevelLadder;
