import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchMain } from '@/store/features/main/mainSlice';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/app/constants/app-constants';
import { greetingTimeOfDay, formatNumber } from '@/utils/helpers/format';
import { formatCountdown, formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function Spark({ path, up }) {
  if (!path) return null;
  const area = `${path} V36 H0 Z`;
  return (
    <svg
      className={`spark spark--${up ? 'up' : 'down'}`}
      viewBox="0 0 120 36"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="spark__area" d={area} />
      <path className="spark__line" d={path} />
    </svg>
  );
}

function MainPage() {
  const dispatch = useDispatch();
  const { actor } = useAuth();
  const { data, loading } = useSelector((state) => state.main);
  const [countdown, setCountdown] = useState('—');

  useEffect(() => {
    dispatch(fetchMain());
  }, [dispatch]);

  const nextEvent = data?.nextEvent || null;
  const signals = data?.latestSignals || (data?.latestSignal ? [data.latestSignal] : []);
  const announcements = data?.announcements || [];
  const featured = data?.featuredNews || null;
  const pairs = data?.pairs || [];
  const ibName = data?.ib?.name || null;
  const equity = data?.equity || null;
  const signalMix = data?.signalMix || null;

  useEffect(() => {
    const next = nextEvent?.startsAt;
    if (!next) {
      setCountdown('—');
      return undefined;
    }
    const tick = () => setCountdown(formatCountdown(next));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [nextEvent?.startsAt]);

  const name = actor?.name || actor?.email || 'Trader';
  const greeting = resolveCopy('main.greeting', {
    timeOfDay: greetingTimeOfDay(),
    name,
  });

  return (
    <div className="page page--main desk-home">
      <div className="hero-line">
        <h3>{greeting}</h3>
        <p>
          {resolveCopy('brand.tagline')}
          {ibName ? (
            <>
              {' '}
              · Your IB: <strong>{ibName}</strong>
            </>
          ) : null}
        </p>
      </div>

      {pairs.length ? (
        <div className="market-strip">
          {pairs.slice(0, 4).map((pair) => {
            const up = Number(pair.change) >= 0;
            return (
              <div className="pair" key={pair.symbol || pair.id}>
                <div className="pair__top">
                  <div className="sym">{pair.symbol}</div>
                  {pair.change != null ? (
                    <div className={`delta delta--${up ? 'up' : 'down'}`}>
                      {up ? '+' : ''}
                      {Number(pair.change).toFixed(2)}%
                    </div>
                  ) : null}
                </div>
                <div className="px">{pair.price ?? '—'}</div>
                <Spark path={pair.spark} up={up} />
              </div>
            );
          })}
        </div>
      ) : null}

      {equity || signalMix ? (
        <div className="charts-row">
          {equity ? (
            <div className="panel chart-panel">
              <div className="panel__head">
                <h4>Desk equity · 30d</h4>
                {equity.change != null ? (
                  <span
                    className={`mono tiny chart-panel__stat ${
                      Number(equity.change) >= 0 ? 'delta--up' : 'delta--down'
                    }`}
                  >
                    {Number(equity.change) >= 0 ? '+' : ''}
                    {Number(equity.change).toFixed(1)}%
                  </span>
                ) : null}
              </div>
              <div className="panel__body chart-panel__body">
                {equity.svgPath ? (
                  <svg
                    className="equity-chart"
                    viewBox="0 0 560 160"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label="Desk equity curve"
                  >
                    <g className="equity-chart__grid">
                      <line x1="0" y1="40" x2="560" y2="40" />
                      <line x1="0" y1="80" x2="560" y2="80" />
                      <line x1="0" y1="120" x2="560" y2="120" />
                    </g>
                    <path className="equity-chart__line" d={equity.svgPath} />
                  </svg>
                ) : (
                  <p className="muted">{resolveCopy('common.noRecords')}</p>
                )}
              </div>
            </div>
          ) : null}

          {signalMix ? (
            <div className="panel chart-panel">
              <div className="panel__head">
                <h4>Signal mix</h4>
                {signalMix.live != null ? (
                  <span className="mono tiny chart-panel__stat">{signalMix.live} live</span>
                ) : null}
              </div>
              <div className="panel__body mix-panel">
                <div className="mix-legend">
                  <div className="mix-legend__row">
                    <span className="swatch swatch--buy" />
                    <span>BUY bias</span>
                    <strong>{signalMix.buy ?? '—'}</strong>
                  </div>
                  <div className="mix-legend__row">
                    <span className="swatch swatch--sell" />
                    <span>SELL bias</span>
                    <strong>{signalMix.sell ?? '—'}</strong>
                  </div>
                  {signalMix.hitRate != null ? (
                    <div className="mix-bars">
                      <div className="mix-bars__label">Hit rate · 7d</div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${Math.min(100, Number(signalMix.hitRate))}%` }}
                        />
                      </div>
                      <div className="mix-bars__meta">
                        <span>Wins {signalMix.wins ?? '—'}</span>
                        <span>{signalMix.hitRate}%</span>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="pulse">
        <div className="panel">
          <div className="panel__head">
            <h4>{resolveCopy('main.latestSignal')}</h4>
            <Link to={ROUTES.SIGNALS}>{resolveCopy('common.viewAll')}</Link>
          </div>
          <div className="panel__body">
            {signals.length ? (
              signals.slice(0, 3).map((signal) => {
                const buy = String(signal.direction).toUpperCase() === 'BUY';
                return (
                  <div className="signal-row" key={signal.id || `${signal.pair}-${signal.publishedAt}`}>
                    <span className={`badge badge--${buy ? 'buy' : 'sell'}`}>
                      {String(signal.direction).toUpperCase()}
                    </span>
                    <div>
                      <strong>{signal.pair}</strong>
                      <div className="tiny">
                        Entry {formatNumber(signal.entry)}
                        {signal.stopLoss != null ? ` · SL ${formatNumber(signal.stopLoss)}` : ''}
                        {signal.takeProfit != null ? ` · TP ${formatNumber(signal.takeProfit)}` : ''}
                      </div>
                    </div>
                    <span className="mono tiny">{formatRelativeTime(signal.publishedAt)}</span>
                  </div>
                );
              })
            ) : (
              <p className="muted">
                {loading ? resolveCopy('common.loading') : resolveCopy('common.noRecords')}
              </p>
            )}
          </div>
        </div>

        <div className="event-soon">
          <p className="kicker">{resolveCopy('main.nextEvent')}</p>
          {nextEvent ? (
            <>
              <h4>{nextEvent.title}</h4>
              <p className="muted">
                {[nextEvent.currency, nextEvent.impact].filter(Boolean).join(' · ') || '—'}
              </p>
              <div className="countdown">{countdown}</div>
            </>
          ) : (
            <p className="muted">
              {loading ? resolveCopy('common.loading') : resolveCopy('common.noRecords')}
            </p>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel__head">
            <h4>{resolveCopy('main.announcements')}</h4>
            <Link to={ROUTES.NEWS}>{resolveCopy('common.viewAll')}</Link>
          </div>
          <div className="panel__body stack">
            {announcements.length ? (
              announcements.slice(0, 3).map((item) => (
                <div key={item.id}>
                  <strong>{item.title}</strong>
                  <div className="tiny">{formatRelativeTime(item.publishedAt)}</div>
                </div>
              ))
            ) : (
              <p className="muted">
                {loading ? resolveCopy('common.loading') : resolveCopy('common.noRecords')}
              </p>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel__head">
            <h4>{resolveCopy('main.featuredNews')}</h4>
            <Link to={ROUTES.NEWS}>{resolveCopy('common.viewAll')}</Link>
          </div>
          <div className="panel__body">
            {featured ? (
              <>
                <p className="kicker">{featured.source || 'Desk'}</p>
                <h4>{featured.headline || featured.title || '—'}</h4>
                <p className="muted">{featured.summary || ''}</p>
              </>
            ) : (
              <p className="muted">
                {loading ? resolveCopy('common.loading') : resolveCopy('common.noRecords')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default MainPage;
