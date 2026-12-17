import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import Button from '@/components/common/Button';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { TextInput } from '@/components/forms';
import {
  SIGNAL_ACTIONS_BY_STATUS,
  SIGNAL_DESTRUCTIVE_ACTIONS,
  SIGNAL_STATUS_OPEN,
  SIGNAL_STATUS_PENDING,
  SIGNAL_STATUS_TERMINAL,
} from '@/app/constants/app-constants';
import { signalAction } from '@/store/features/signals/signalsSlice';
import { validateSignalLevels } from '@/utils/signals/validateSignalDraft';
import { resolveCopy } from '@/utils/helpers/copy';

function actionsForStatus(status) {
  if (SIGNAL_STATUS_TERMINAL.has(status)) return [];
  if (SIGNAL_STATUS_PENDING.has(status) || SIGNAL_STATUS_OPEN.has(status)) {
    return SIGNAL_ACTIONS_BY_STATUS[status] || [];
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

function firstLevelError(errors) {
  const order = ['stopLoss', 'tp1', 'tp2', 'tp3', 'entry'];
  for (let i = 0, j = order.length; i < j; i++) {
    if (errors[order[i]]) return resolveCopy(errors[order[i]]);
  }
  const keys = Object.keys(errors);
  return keys.length ? resolveCopy(errors[keys[0]]) : null;
}

const ACTION_LABEL_KEY = {
  cancel: 'signalsDesk.actions.cancel',
  close_half: 'signalsDesk.actions.closeHalf',
  close_full: 'signalsDesk.actions.closeFull',
  tp_reached: 'signalsDesk.actions.tpReached',
  sl_reached: 'signalsDesk.actions.slReached',
};

/**
 * Publisher lifecycle controls for an open or pending signal (spec §08).
 * Calls POST /signals/:uuid/actions then onDone() so the parent can reload.
 */
function SignalActionsPanel({ signalId, status, orderType, entry, stopLoss, takeProfits, onDone }) {
  const dispatch = useDispatch();
  const available = useMemo(() => actionsForStatus(status), [status]);
  const [levels, setLevels] = useState(() => levelsFromProps(stopLoss, takeProfits));
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [ok, setOk] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    setLevels(levelsFromProps(stopLoss, takeProfits));
  }, [stopLoss, takeProfits]);

  if (!available.length) return null;

  const run = async (action, body = {}) => {
    if (!signalId || busy) return;
    setBusy(action);
    setError(null);
    setOk(null);
    setConfirmAction(null);
    const result = await dispatch(signalAction({ uuid: signalId, action, ...body }));
    setBusy(null);
    if (signalAction.fulfilled.match(result)) {
      setOk(resolveCopy(`signalsDesk.actions.ok.${action}`));
      onDone?.();
      return;
    }
    setError(serverMessage(result.payload));
  };

  const requestAction = (action, body = {}) => {
    if (SIGNAL_DESTRUCTIVE_ACTIONS.has(action)) {
      setConfirmAction({ action, body });
      return;
    }
    run(action, body);
  };

  const onMoveSl = (event) => {
    event.preventDefault();
    const { errors, prices } = validateSignalLevels({
      orderType,
      entry,
      stopLoss: levels.stop_loss,
      requireStopLoss: true,
    });
    if (errors.stopLoss || errors.entry) {
      setError(firstLevelError(errors));
      return;
    }
    run('move_sl', { stop_loss: prices.stopLoss });
  };

  const onMoveTp = (event) => {
    event.preventDefault();
    const { errors, prices } = validateSignalLevels({
      orderType,
      entry,
      tp1: levels.take_profit,
      tp2: levels.take_profit_2,
      tp3: levels.take_profit_3,
    });
    const body = {};
    if (prices.tp1) body.take_profit = prices.tp1;
    if (prices.tp2) body.take_profit_2 = prices.tp2;
    if (prices.tp3) body.take_profit_3 = prices.tp3;
    if (!Object.keys(body).length) {
      setError(resolveCopy('signalsDesk.actions.tpRequired'));
      return;
    }
    if (errors.tp1 || errors.tp2 || errors.tp3 || errors.entry) {
      setError(firstLevelError(errors));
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
          <Button type="button" variant="primary" size="sm" loading={busy === 'activate'} disabled={Boolean(busy)} onClick={() => requestAction('activate')}>
            {resolveCopy('signalsDesk.actions.activate')}
          </Button>
        ) : null}
        {available.includes('cancel') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'cancel'} disabled={Boolean(busy)} onClick={() => requestAction('cancel')}>
            {resolveCopy('signalsDesk.actions.cancel')}
          </Button>
        ) : null}
        {available.includes('close_half') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'close_half'} disabled={Boolean(busy)} onClick={() => requestAction('close_half')}>
            {resolveCopy('signalsDesk.actions.closeHalf')}
          </Button>
        ) : null}
        {available.includes('close_full') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'close_full'} disabled={Boolean(busy)} onClick={() => requestAction('close_full')}>
            {resolveCopy('signalsDesk.actions.closeFull')}
          </Button>
        ) : null}
        {available.includes('tp_reached') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'tp_reached'} disabled={Boolean(busy)} onClick={() => requestAction('tp_reached')}>
            {resolveCopy('signalsDesk.actions.tpReached')}
          </Button>
        ) : null}
        {available.includes('sl_reached') ? (
          <Button type="button" variant="outline" size="sm" loading={busy === 'sl_reached'} disabled={Boolean(busy)} onClick={() => requestAction('sl_reached')}>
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

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction ? ACTION_LABEL_KEY[confirmAction.action] : 'signalsDesk.actions.title'}
        message={confirmAction ? `signalsDesk.actions.confirm.${confirmAction.action}` : ''}
        confirmLabel={confirmAction ? ACTION_LABEL_KEY[confirmAction.action] : 'common.confirm'}
        danger
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && run(confirmAction.action, confirmAction.body)}
      />
    </section>
  );
}

export default SignalActionsPanel;
