import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCalendar } from '@/store/features/calendar/calendarSlice';
import { formatCountdown } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function impactClass(impact) {
  const value = String(impact || '').toLowerCase();
  if (value === 'high') return 'high';
  if (value === 'medium' || value === 'med') return 'med';
  return 'low';
}

function CalendarPage() {
  const dispatch = useDispatch();
  const calendar = useSelector((state) => state.calendar);
  const [currency, setCurrency] = useState('all');
  const [impact, setImpact] = useState('all');
  const [countdown, setCountdown] = useState('—');

  useEffect(() => {
    dispatch(fetchCalendar({}));
  }, [dispatch]);

  const source = calendar.items || [];

  const items = useMemo(() => {
    return source.filter((item) => {
      if (currency !== 'all' && String(item.currency).toUpperCase() !== currency) return false;
      if (impact !== 'all' && impactClass(item.impact) !== impact) return false;
      return true;
    });
  }, [source, currency, impact]);

  const nextHigh = useMemo(() => {
    const sorted = [...source].sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    return sorted.find((item) => impactClass(item.impact) === 'high') || sorted[0] || null;
  }, [source]);

  useEffect(() => {
    if (!nextHigh?.startsAt) {
      setCountdown('—');
      return undefined;
    }
    const tick = () => setCountdown(formatCountdown(nextHigh.startsAt));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [nextHigh?.startsAt]);

  return (
    <div className="page page--calendar">
      <div className="page-head">
        <div>
          <h3>{resolveCopy('calendar.title')}</h3>
          <p>Know what can move the tape.</p>
        </div>
        <div className="filters">
          <label className="desk-select">
            <span className="sr-only">Currency</span>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency">
              <option value="all">Currency: All</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </select>
          </label>
          <label className="desk-select">
            <span className="sr-only">Impact</span>
            <select value={impact} onChange={(e) => setImpact(e.target.value)} aria-label="Impact">
              <option value="all">Impact: All</option>
              <option value="high">High</option>
              <option value="med">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
        </div>
      </div>

      <div className="session-heat panel">
        <div className="session-heat__label">Sessions</div>
        <div className="session-heat__track">
          <span className="sess sess--done">Asia</span>
          <span className="sess sess--live">
            London
            <span className="pulse-dot" />
          </span>
          <span className="sess">New York</span>
        </div>
      </div>

      {nextHigh ? (
        <div className="event-soon cal-hero">
          <div>
            <p className="kicker">Next high-impact</p>
            <h4>{nextHigh.title}</h4>
            <p className="muted">
              {nextHigh.currency}
              {nextHigh.forecast != null ? ` · Forecast ${nextHigh.forecast}` : ''}
              {nextHigh.previous != null ? ` · Prev ${nextHigh.previous}` : ''}
            </p>
          </div>
          <div className="countdown">{countdown}</div>
        </div>
      ) : null}

      <div className="cal-list">
        {items.length ? (
          items.map((item) => {
            const level = impactClass(item.impact);
            const when = item.startsAt ? new Date(item.startsAt) : null;
            const day = when
              ? when.toLocaleDateString(undefined, { weekday: 'short' })
              : '—';
            const time = when
              ? when.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
              : '—';
            const vol = Number(item.vol) || (level === 'high' ? 90 : level === 'med' ? 55 : 25);

            return (
              <article
                key={item.id}
                className={`cal-row${level === 'high' ? ' cal-row--high' : level === 'med' ? ' cal-row--med' : ''}`}
              >
                <div className="cal-row__when">
                  <span className="mono">{day}</span>
                  <strong>{time}</strong>
                </div>
                <div className="cal-row__main">
                  <div className="cal-row__title">
                    <span className="ccy">{item.currency}</span>
                    <strong>{item.title}</strong>
                    <span className={`impact impact--${level}`}>
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                  <div className="cal-metrics">
                    <span>
                      Act <em>{item.actual || '—'}</em>
                    </span>
                    <span>
                      Fcst <em>{item.forecast || '—'}</em>
                    </span>
                    <span>
                      Prev <em>{item.previous || '—'}</em>
                    </span>
                  </div>
                </div>
                <div className="cal-row__vol">
                  <span className="tiny muted">Vol risk</span>
                  <div className="vol-bar">
                    <i style={{ width: `${Math.min(100, vol)}%` }} />
                  </div>
                </div>
              </article>
            );
          })
        ) : (
          <p className="muted">
            {calendar.loading ? resolveCopy('common.loading') : resolveCopy('calendar.empty')}
          </p>
        )}
      </div>
    </div>
  );
}

export default CalendarPage;
