import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import Button from '@/components/common/Button';
import { TextInput } from '@/components/forms';
import { signalAction } from '@/store/features/signals/signalsSlice';
import { resolveCopy } from '@/utils/helpers/copy';

const OPEN = new Set(['active', 'partially_closed']);
const PENDING = new Set(['pending']);
const TERMINAL = new Set(['fully_closed', 'closed', 'cancelled', 'expired', 'tp_reached', 'sl_reached', 'draft']);

function actionsForStatus(status) {
  if (TERMINAL.has(status)) return [];
  if (PENDING.has(status)) {
    return ['activate', 'cancel', 'move_sl', 'move_tp'];
  }
  if (OPEN.has(status)) {
    return ['move_sl', 'move_tp', 'close_half', 'close_full', 'tp_reached', 'sl_reached'];
  }
  return [];
}

function levelsFromProps(stopLoss, takeProfits) {
  return {
    stop_loss: stopLoss != null ? String(stopLoss) : '',
    take_profit: takeProfits?.[0] != null ? String(takeProfits[0]) : '',
    take_profit_2: takeProfits?.[1] != null ? String(takeProfits[1]) : '',
    take_profit_3: takeProfits?.[2] != null ? String(takeProfits[2]) : '',
  };
}

function serverMessage(payload) {
  return payload?.errors?.[0]?.message || payload?.message || resolveCopy('signalsDesk.actions.error');
}

/**
 * Publisher lifecycle controls for an open or pending signal (spec §08).
 * Calls POST /signals/:uuid/actions then onDone() so the parent can reload.
 */
function SignalActionsPanel({ signalId, status, stopLoss, takeProfits, onDone }) {
  const dispatch = useDispatch();
  const available = useMemo(() => actionsForStatus(status), [status]);
  const [levels, setLevels] = useState(() => levelsFromProps(stopLoss, takeProfits));
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [ok, setOk] = useState(null);

  useEffect(() => {
    setLevels(levelsFromProps(stopLoss, takeProfits));
  }, [stopLoss, takeProfits]);

  if (!available.length) return null;

  const run = async (action, body = {}) => {
    if (!signalId || busy) return;
    setBusy(action);
    setError(null);
    setOk(null);
    const result = await dispatch(signalAction({ uuid: signalId, action, ...body }));
    setBusy(null);
    if (signalAction.fulfilled.match(result)) {
      setOk(resolveCopy(`signalsDesk.actions.ok.${action}`));
      onDone?.();
      return;
    }
    setError(serverMessage(result.payload));
  };

  const onMoveSl = (event) => {
    event.preventDefault();
    const value = Number(levels.stop_loss);
    if (!Number.isFinite(value) || value <= 0) {
      setError(resolveCopy('signalsDesk.error.number'));
      return;
    }
    run('move_sl', { stop_loss: value });
  };

  const onMoveTp = (event) => {
    event.preventDefault();
    const body = {};
    ['take_profit', 'take_profit_2', 'take_profit_3'].forEach((field) => {
      const raw = levels[field]?.trim();
      if (!raw) return;
      const value = Number(raw);
      if (!Number.isFinite(value) || value <= 0) return;
      body[field] = value;
    });
    if (!Object.keys(body).length) {
      setError(resolveCopy('signalsDesk.actions.tpRequired'));
      return;
    }
    run('move_tp', body);
  };

  return (
    <section className="tk-panel tk-actions" aria-labelledby="tk-actions-title">
      <p className="tk-eyebrow" id="tk-actions-title">{resolveCopy('signalsDesk.actions.title')}</p>
      <p className="tk-muted tk-small">{resolveCopy('signalsDesk.actions.subtitle')}</p>

      {available.includes('move_sl') ? (
        <form className="tk-actions__group" onSubmit={onMoveSl}>
          <TextInput
            label="signalsDesk.stopLoss"
            inputMode="decimal"
            value={levels.stop_loss}
            onChange={(e) => setLevels((c) => ({ ...c, stop_loss: e.target.value }))}
          />
          <Button type="submit" variant="outline" size="sm" loading={busy === 'move_sl'} disabled={Boolean(busy)}>
            {resolveCopy('signalsDesk.actions.moveSl')}
          </Button>
        </form>
      ) : null}

      {available.includes('move_tp') ? (
        <form className="tk-actions__group" onSubmit={onMoveTp}>
          <div className="desk-form__row desk-form__row--three">
            <TextInput
              label="signalsDesk.tp1"
              inputMode="decimal"
              value={levels.take_profit}
              onChange={(e) => setLevels((c) => ({ ...c, take_profit: e.target.value }))}
            />
            <TextInput
              label="signalsDesk.tp2"
              inputMode="decimal"
              value={levels.take_profit_2}
              onChange={(e) => setLevels((c) => ({ ...c, take_profit_2: e.target.value }))}
            />
            <TextInput
              label="signalsDesk.tp3"
              inputMode="decimal"
              value={levels.take_profit_3}
              onChange={(e) => setLevels((c) => ({ ...c, take_profit_3: e.target.value }))}
            />
          </div>
          <Button type="submit" variant="outline" size="sm" loading={busy === 'move_tp'} disabled={Boolean(busy)}>
            {resolveCopy('signalsDesk.actions.moveTp')}
          </Button>
        </form>
      ) : null}

      <div className="tk-actions__buttons">
        {available.includes('activate') ? (
          <Button type="button" variant="primary" size="sm" loading={busy === 'activate'} disabled={Boolean(busy)} onClick={() => run('activate')}>
            {resolveCopy('signalsDesk.actions.activate')}
          </Button>
        ) : null}
        {available.includes('cancel') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'cancel'} disabled={Boolean(busy)} onClick={() => run('cancel')}>
            {resolveCopy('signalsDesk.actions.cancel')}
          </Button>
        ) : null}
        {available.includes('close_half') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'close_half'} disabled={Boolean(busy)} onClick={() => run('close_half')}>
            {resolveCopy('signalsDesk.actions.closeHalf')}
          </Button>
        ) : null}
        {available.includes('close_full') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'close_full'} disabled={Boolean(busy)} onClick={() => run('close_full')}>
            {resolveCopy('signalsDesk.actions.closeFull')}
          </Button>
        ) : null}
        {available.includes('tp_reached') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'tp_reached'} disabled={Boolean(busy)} onClick={() => run('tp_reached')}>
            {resolveCopy('signalsDesk.actions.tpReached')}
          </Button>
        ) : null}
        {available.includes('sl_reached') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'sl_reached'} disabled={Boolean(busy)} onClick={() => run('sl_reached')}>
            {resolveCopy('signalsDesk.actions.slReached')}
          </Button>
        ) : null}
      </div>

      {ok ? <p className="desk-form__note desk-form__note--ok" aria-live="polite">{ok}</p> : null}
      {error ? (
        <p className="desk-form__note desk-form__note--error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="tk-note tk-small">
        <span className="tk-note__icon" aria-hidden="true">i</span>
        {resolveCopy('signalsDesk.actions.hint')}
      </p>
    </section>
  );
}

export default SignalActionsPanel;
