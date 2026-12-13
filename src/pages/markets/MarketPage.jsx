import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, Navigate, NavLink, useParams } from 'react-router-dom';
import clsx from 'clsx';
import LevelLadder from '@/components/signals/LevelLadder';
import Sparkline from '@/components/market/Sparkline';
import { useQuote } from '@/hooks/useQuotes';
import SidePill from '@/components/signals/SidePill';
import { normalizeSignal, formatSignalPrice } from '@/utils/signals/normalizeSignal';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES, ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';
import { formatBeirutDateTime, formatRelativeTime } from '@/utils/helpers/date';

export const MARKETS = ['XAUUSD', 'XAGUSD', 'USOIL', 'NAS100', 'US30'];
export const marketPath = (code) => `${ROUTES.MARKETS}/${String(code).toUpperCase()}`;

const shortName = (code) => {
  const key = `instrument.short.${code}`;
  const label = resolveCopy(key);
  return label === key ? code : label;
};

const OUTCOME = { tp_reached: 'win', sl_reached: 'loss' };
const rows = (result) => {
  if (result.status !== 'fulfilled') return [];
  const data = result.value?.data?.data;
  return Array.isArray(data) ? data : [];
};

/** The market's price right now, from whichever provider the API is set to. */
function LiveQuote({ code }) {
  const { quote, previous, source } = useQuote(code);
  if (!quote) return null;
  const dir = quote.change > 0 ? 'up' : quote.change < 0 ? 'down' : 'flat';
  const tick = previous == null || previous === quote.last ? null : quote.last > previous ? 'tick-up' : 'tick-down';
  const f = (v) => formatSignalPrice(v, quote.decimals);
  return (
    <div className={clsx('market-quote', `market-quote--${dir}`)}>
      <div className="market-quote__main">
        <span key={quote.last} className={clsx('market-quote__price', tick)} dir="ltr">{f(quote.last)}</span>
        <span className="market-quote__change" dir="ltr">
          <span aria-hidden="true">{dir === 'up' ? '▲' : dir === 'down' ? '▼' : '•'}</span>
          {quote.change > 0 ? '+' : ''}{f(quote.change)} ({quote.changePct > 0 ? '+' : ''}{quote.changePct.toFixed(2)}%)
        </span>
      </div>
      <Sparkline className="market-quote__spark" points={quote.spark} width={180} height={44} />
      <dl className="market-quote__facts">
        <div><dt>{resolveCopy('market.price.bid')}</dt><dd>{f(quote.bid)}</dd></div>
        <div><dt>{resolveCopy('market.price.ask')}</dt><dd>{f(quote.ask)}</dd></div>
        <div><dt>{resolveCopy('market.price.high')}</dt><dd>{f(quote.high)}</dd></div>
        <div><dt>{resolveCopy('market.price.low')}</dt><dd>{f(quote.low)}</dd></div>
      </dl>
      {source === 'seed' ? (
        <p className="market-quote__note">
          <span className="ticker__badge">{resolveCopy('ticker.sample')}</span> {resolveCopy('ticker.sampleHint')}
        </p>
      ) : null}
    </div>
  );
}

/**
 * One page per market. What is open now (the ladder), how the last signals on this market ended,
 * and the analyses written about it. Levels are the publishers' levels, never live prices.
 */
function MarketPage() {
  const { code: rawCode = '' } = useParams();
  const code = rawCode.toUpperCase();
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [state, setState] = useState({ loading: true, signals: [], analyses: [], total: 0 });

  useEffect(() => {
    if (!MARKETS.includes(code)) return undefined;
    let alive = true;
    setState((prev) => ({ ...prev, loading: true }));
    const api = cfxApi(token);
    Promise.allSettled([
      api.get(API_ROUTES.SIGNALS, { params: { instrument: code, page: 1, pageSize: 30 } }),
      api.get(API_ROUTES.ANALYSIS, { params: { instrument: code, page: 1, pageSize: 6 } }),
    ]).then(([signals, analyses]) => {
      if (!alive) return;
      setState({
        loading: false,
        signals: rows(signals).map(normalizeSignal).filter(Boolean),
        total: signals.status === 'fulfilled' ? signals.value?.data?.total ?? 0 : 0,
        analyses: rows(analyses),
      });
    });
    return () => {
      alive = false;
    };
  }, [code, token]);

  const live = useMemo(() => state.signals.find((s) => s.isLive) || null, [state.signals]);
  const record = useMemo(() => {
    const closed = state.signals.filter((s) => OUTCOME[s.status]);
    const wins = closed.filter((s) => OUTCOME[s.status] === 'win').length;
    return { closed: closed.length, wins, losses: closed.length - wins };
  }, [state.signals]);

  if (!MARKETS.includes(code)) return <Navigate to={marketPath(MARKETS[0])} replace />;

  const name = shortName(code);
  const latest = live || state.signals[0] || null;

  return (
    <div className="page market">
      <nav className="market__switch" aria-label={resolveCopy('market.switch')}>
        {MARKETS.map((id) => (
          <NavLink key={id} to={marketPath(id)} className={({ isActive }) => clsx('market__tab', isActive && 'is-active')}>
            <span className="market__tab-name">{shortName(id)}</span>
            <span className="market__tab-code">{id}</span>
          </NavLink>
        ))}
      </nav>

      <header className="market__head">
        <p className="market__eyebrow">{resolveCopy('market.eyebrow')}</p>
        <h1 className="market__title">
          <span className="au-accent-word">{name}</span>
          <span className="market__code">{code}</span>
        </h1>
        <p className="market__sub">
          {state.loading
            ? ' '
            : resolveCopy('market.summary', { n: state.total, name })}
        </p>
        <LiveQuote code={code} />
      </header>

      <div className="market__grid">
        <div className="market__main">
          <section className="tk-panel market__now">
            <header className="market__panel-head">
              <h2>{resolveCopy(live ? 'market.open' : 'market.latest')}</h2>
              {latest ? (
                <span className="market__when">
                  {latest.publisher ? `${latest.publisher} · ` : ''}
                  {formatRelativeTime(latest.publishedAt || latest.updatedAt)}
                </span>
              ) : null}
            </header>
            {state.loading ? (
              <div className="market__skeleton" />
            ) : latest ? (
              <>
                <div className="market__now-meta">
                  <SidePill signal={latest} />
                  <span className={clsx('market__status', `market__status--${OUTCOME[latest.status] || (latest.isLive ? 'live' : 'done')}`)}>
                    {resolveCopy(`signals.status.${latest.status}`)}
                  </span>
                </div>
                <LevelLadder signal={latest} />
                <p className="market__note">{resolveCopy('market.levelsNote')}</p>
                <Link to={`${ROUTES.SIGNALS}?signal=${encodeURIComponent(latest.id)}`} className="btn btn-secondary btn-sm">
                  {resolveCopy('market.openSignal')}
                </Link>
              </>
            ) : (
              <p className="market__empty">{resolveCopy('market.noSignals', { name })}</p>
            )}
          </section>

          <section className="tk-panel market__record">
            <header className="market__panel-head">
              <h2>{resolveCopy('market.record')}</h2>
              {record.closed ? (
                <span className="market__score" title={resolveCopy('market.scoreHint')}>
                  <span className="market__score-win">{resolveCopy('market.wins', { n: record.wins })}</span>
                  <span className="market__score-bar" aria-hidden="true">
                    <span style={{ inlineSize: `${(record.wins / record.closed) * 100}%` }} />
                  </span>
                  <span className="market__score-loss">{resolveCopy('market.losses', { n: record.losses })}</span>
                </span>
              ) : null}
            </header>
            {state.loading ? (
              <div className="market__skeleton market__skeleton--rows" />
            ) : state.signals.length ? (
              <ol className="market__rows">
                {state.signals.map((s) => (
                  <li key={s.id}>
                    <Link to={`${ROUTES.SIGNALS}?signal=${encodeURIComponent(s.id)}`} className="market__row">
                      <span className={clsx('market__dot', `market__dot--${OUTCOME[s.status] || (s.isLive ? 'live' : 'done')}`)} aria-hidden="true" />
                      <SidePill signal={s} />
                      <span className="market__row-price">{formatSignalPrice(s.entry, s.decimals) ?? '—'}</span>
                      <span className="market__row-status">{resolveCopy(`signals.status.${s.status}`)}</span>
                      <span className="market__row-when">{s.publishedAt ? formatBeirutDateTime(s.publishedAt) : '—'}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="market__empty">{resolveCopy('market.noSignals', { name })}</p>
            )}
          </section>
        </div>

        <aside className="market__side">
          <section className="tk-panel">
            <header className="market__panel-head">
              <h2>{resolveCopy('market.analyses')}</h2>
              <Link to={`${ROUTES.ANALYSIS}?instrument=${code}`} className="ops-list__all">{resolveCopy('ops.seeAll')}</Link>
            </header>
            {state.loading ? (
              <div className="market__skeleton market__skeleton--rows" />
            ) : state.analyses.length ? (
              <ul className="market__analyses">
                {state.analyses.map((a) => (
                  <li key={a.uuid}>
                    <Link to={`${ROUTES.ANALYSIS}?read=${encodeURIComponent(a.uuid)}`} className="market__analysis">
                      <span className="market__analysis-title" dir="auto">{a.title}</span>
                      <span className="market__analysis-when">{formatRelativeTime(a.published_at || a.created_at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="market__empty">{resolveCopy('market.noAnalyses', { name })}</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

export default MarketPage;
