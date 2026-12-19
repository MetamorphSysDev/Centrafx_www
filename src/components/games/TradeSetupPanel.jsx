import { resolveCopy } from '@/utils/helpers/copy';

const FIELDS = [
  { field: 'entry', labelKey: 'games.sniper.entry' },
  { field: 'stopLoss', labelKey: 'games.sniper.sl' },
  { field: 'takeProfit', labelKey: 'games.sniper.tp' },
];

function formatMetric(value, suffix = '') {
  return value == null ? '—' : `${value}${suffix}`;
}

/** Side toggle, typed levels kept in sync with the chart lines, live risk/reward, submit. */
function TradeSetupPanel({
  draft,
  metrics,
  error = null,
  precision,
  disabled = false,
  submitting = false,
  onSideChange,
  onFieldChange,
  onSubmit,
}) {
  const side = draft?.side || null;
  const step = 10 ** -Number(precision || 0);

  return (
    <div className="trade-setup">
      <div className="predict-row trade-setup__sides" role="group" aria-label={resolveCopy('games.sniper.side')}>
        <button
          type="button"
          className={`predict predict--up${side === 'buy' ? ' is-active' : ''}`}
          aria-pressed={side === 'buy'}
          disabled={disabled}
          onClick={() => onSideChange('buy')}
        >
          {resolveCopy('games.sniper.buy')}
        </button>
        <button
          type="button"
          className={`predict predict--down${side === 'sell' ? ' is-active' : ''}`}
          aria-pressed={side === 'sell'}
          disabled={disabled}
          onClick={() => onSideChange('sell')}
        >
          {resolveCopy('games.sniper.sell')}
        </button>
      </div>

      {side ? (
        <>
          <div className="trade-setup__inputs">
            {FIELDS.map(({ field, labelKey }) => (
              <label key={field} className={`trade-setup__field trade-setup__field--${field}`}>
                <span className="tiny muted">{resolveCopy(labelKey)}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step={step}
                  value={draft[field] ?? ''}
                  disabled={disabled}
                  aria-invalid={error?.field === field}
                  onChange={(event) => onFieldChange(field, event.target.value)}
                />
              </label>
            ))}
          </div>

          <dl className="trade-setup__metrics">
            <div>
              <dt>{resolveCopy('games.sniper.riskPips')}</dt>
              <dd className="mono">{formatMetric(metrics?.riskPips)}</dd>
            </div>
            <div>
              <dt>{resolveCopy('games.sniper.rewardPips')}</dt>
              <dd className="mono">{formatMetric(metrics?.rewardPips)}</dd>
            </div>
            <div>
              <dt>{resolveCopy('games.sniper.rr')}</dt>
              <dd className="mono">{metrics?.rr == null ? '—' : `1:${metrics.rr}`}</dd>
            </div>
          </dl>

          {error ? <p className="form-error">{error.message}</p> : null}

          <button
            type="button"
            className="btn btn--primary trade-setup__submit"
            disabled={disabled || submitting || Boolean(error)}
            onClick={onSubmit}
          >
            {resolveCopy('games.sniper.submit')}
          </button>
        </>
      ) : (
        <p className="tiny muted">{resolveCopy('games.sniper.pickSide')}</p>
      )}
    </div>
  );
}

export default TradeSetupPanel;
