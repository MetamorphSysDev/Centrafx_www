import { useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { TextInput, Textarea, SelectField } from '@/components/forms';
import { SIGNAL_DIRECTIONS } from '@/app/constants/app-constants';
import { publishSignal } from '@/store/features/signals/signalsSlice';
import { buildSignalPreview } from '@/utils/signals/previewTemplate';
import { resolveCopy } from '@/utils/helpers/copy';

const DIRECTION_OPTIONS = [
  { value: SIGNAL_DIRECTIONS.BUY, labelKey: 'signalsDesk.direction' },
  { value: SIGNAL_DIRECTIONS.SELL, labelKey: 'signalsDesk.direction' },
];

const INITIAL = {
  pair: 'EUR/USD',
  direction: SIGNAL_DIRECTIONS.BUY,
  entry: '1.0850',
  stopLoss: '1.0820',
  takeProfit: '1.0910',
  notes: 'Momentum breakout setup',
};

function SignalsDeskPage() {
  const dispatch = useDispatch();
  const [form, setForm] = useState(INITIAL);
  const preview = useMemo(() => buildSignalPreview(form), [form]);

  const onChange = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const onPublish = async (e) => {
    e.preventDefault();
    await dispatch(
      publishSignal({
        ...form,
        entry: Number(form.entry),
        stopLoss: Number(form.stopLoss),
        takeProfit: Number(form.takeProfit),
      })
    );
  };

  return (
    <div className="page">
      <PageHeader title="signalsDesk.title" />
      <div className="signals-desk">
        <form className="card signals-desk__form" onSubmit={onPublish}>
          <TextInput label="signalsDesk.pair" value={form.pair} onChange={onChange('pair')} required />
          <SelectField
            label="signalsDesk.direction"
            value={form.direction}
            onChange={onChange('direction')}
            options={DIRECTION_OPTIONS}
          />
          <TextInput label="signalsDesk.entry" value={form.entry} onChange={onChange('entry')} required />
          <TextInput label="signalsDesk.stopLoss" value={form.stopLoss} onChange={onChange('stopLoss')} required />
          <TextInput label="signalsDesk.takeProfit" value={form.takeProfit} onChange={onChange('takeProfit')} required />
          <Textarea label="signalsDesk.notes" value={form.notes} onChange={onChange('notes')} rows={4} />
          <Button type="submit" variant="primary">
            signalsDesk.publish
          </Button>
        </form>

        <aside className="card signals-desk__preview">
          <h3>{resolveCopy('signalsDesk.preview')}</h3>
          <pre className="signals-desk__preview-body">{preview}</pre>
        </aside>
      </div>
    </div>
  );
}

export default SignalsDeskPage;