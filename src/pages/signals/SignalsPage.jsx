import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchSignals } from '@/store/features/signals/signalsSlice';
import { formatNumber } from '@/utils/helpers/format';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'closed', label: 'Closed' },
];

function isOpenStatus(status) {
  const value = String(status || 'open').toLowerCase();
  return value === 'open' || value === 'published' || value === 'live';
}

function statusBadge(status) {
  const value = String(status || 'open').toLowerCase();
  if (value.includes('tp') || value === 'won' || value === 'closed_win') {
    return { label: 'Hit TP', className: 'badge--success' };
  }
  if (value.includes('sl') || value === 'lost' || value === 'closed_loss') {
    return { label: 'Hit SL', className: 'badge--sell' };
  }
  if (!isOpenStatus(value)) {
    return { label: 'Closed', className: 'badge--info' };
  }
  return { label: 'Open', className: 'badge--info' };
}

function SignalsPage() {
  const dispatch = useDispatch();
  const signals = useSelector((state) => state.signals);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    dispatch(fetchSignals({}));
  }, [dispatch]);

  const source = signals.items || [];

  const items = useMemo(() => {
    return source.filter((item) => {
      const open = isOpenStatus(item.status);
      if (filter === 'open') return open;
      if (filter === 'closed') return !open;
      return true;
    });
  }, [source, filter]);

  const kpis = useMemo(() => {
    const open = source.filter((item) => isOpenStatus(item.status)).length;
    const hitTp = source.filter((item) => /tp|won|closed_win/i.test(String(item.status || ''))).length;
    const hitSl = source.filter((item) => /sl|lost|closed_loss/i.test(String(item.status || ''))).length;
    const decided = hitTp + hitSl;
    const winRate = decided ? `${Math.round((hitTp / decided) * 100)}%` : '—';
    return { open, hitTp, hitSl, winRate };
  }, [source]);

  return (
    <div className="page page--signals">
      <div className="page-head">
        <div>
          <h3>{resolveCopy('signals.title')}</h3>
          <p>Live ideas from your providers.</p>
        </div>
        <div className="chip-row">
          {FILTERS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className={`chip${filter === chip.id ? ' is-active' : ''}`}
              onClick={() => setFilter(chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="kpi-strip">
        <div className="kpi">
          <span className="tiny muted">Open</span>
          <strong>{kpis.open}</strong>
        </div>
        <div className="kpi">
          <span className="tiny muted">Hit TP</span>
          <strong className="up">{kpis.hitTp}</strong>
        </div>
        <div className="kpi">
          <span className="tiny muted">Hit SL</span>
          <strong className="down">{kpis.hitSl}</strong>
        </div>
        <div className="kpi">
          <span className="tiny muted">Win rate</span>
          <strong>{kpis.winRate}</strong>
        </div>
      </div>

      <div className="signal-board">
        {items.map((item) => {
          const buy = String(item.direction).toUpperCase() === 'BUY';
          const badge = statusBadge(item.status);
          const rr = Number(item.rr) || null;
          const open = isOpenStatus(item.status);

          return (
            <article
              key={item.id}
              className={`signal-card signal-card--${buy ? 'buy' : 'sell'}`}
            >
              <div className="signal-card__head">
                <div>
                  <span className="mono pair-lg">{item.pair}</span>
                  <span className={`badge badge--${buy ? 'buy' : 'sell'}`}>
                    {String(item.direction).toUpperCase()}
                  </span>
                </div>
                <span className={`badge ${badge.className}`}>{badge.label}</span>
              </div>

              <div className="signal-levels">
                <div>
                  <span>Entry</span>
                  <strong className="mono">{formatNumber(item.entry)}</strong>
                </div>
                <div>
                  <span>SL</span>
                  <strong className="mono">{formatNumber(item.stopLoss)}</strong>
                </div>
                <div>
                  <span>TP</span>
                  <strong className="mono">{formatNumber(item.takeProfit)}</strong>
                </div>
              </div>

              {rr != null ? (
                <div className="rr">
                  <span className="tiny">R:R 1 : {rr}</span>
                  <div className="rr__track">
                    <i className="rr__risk" />
                    <i className="rr__reward" style={{ flex: rr }} />
                  </div>
                </div>
              ) : null}

              <div className="signal-card__foot">
                <span className="tiny muted">
                  {item.provider || 'Desk'} · {formatRelativeTime(item.publishedAt)}
                </span>
                {open ? (
                  <span className="mono tiny live-tag">LIVE</span>
                ) : item.pips ? (
                  <span className="mono tiny">+{item.pips} pips</span>
                ) : (
                  <span className="mono tiny">—</span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {!items.length ? (
        <p className="muted">
          {signals.loading ? resolveCopy('common.loading') : resolveCopy('common.noRecords')}
        </p>
      ) : null}
    </div>
  );
}

export default SignalsPage;
