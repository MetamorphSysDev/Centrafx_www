import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import SkeletonList from '@/components/common/SkeletonList';
import { fetchAnalysis } from '@/store/features/analysis/analysisSlice';
import { useAuth } from '@/hooks/useAuth';
import { cfxApi } from '@/utils/api/clients';
import { parseApiData } from '@/utils/helpers/api';
import { API_ROUTES } from '@/app/constants/app-constants';
import { formatBeirutDateTime, formatRelativeTime, isSameBeirutDay } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function normalizeAnalysis(row) {
  return {
    id: row.uuid ?? row.id,
    title: row.title,
    body: row.body ?? null,
    instrument: String(row.instrument ?? row.pair ?? '').toUpperCase(),
    publishedAt: row.published_at ?? row.publishedAt ?? null,
  };
}

/** "Gold" for XAUUSD; the code itself for instruments without a short name. */
function instrumentName(code) {
  if (!code) return '';
  const key = `instrument.short.${code}`;
  const name = resolveCopy(key);
  return name === key ? code : name;
}

function AnalysisReader({ item, onClose }) {
  const { accessToken } = useAuth();
  const [state, setState] = useState({ status: 'idle', body: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!item) return undefined;
    if (item.body) {
      setState({ status: 'ready', body: item.body });
      return undefined;
    }
    let alive = true;
    setState({ status: 'loading', body: null });
    cfxApi(accessToken)
      .get(`${API_ROUTES.ANALYSIS}/${item.id}`)
      .then((response) => {
        if (!alive) return;
        const data = parseApiData(response) || {};
        setState({ status: 'ready', body: data.body || '' });
      })
      .catch(() => alive && setState({ status: 'error', body: null }));
    return () => {
      alive = false;
    };
  }, [item, accessToken, attempt]);

  return (
    <Modal open={Boolean(item)} title={item?.title || ''} onClose={onClose} size="lg">
      {item ? (
        <article className="analysis-reader">
          <p className="analysis-reader__meta">
            <span className="analysis-reader__instrument">{instrumentName(item.instrument)}</span>
            <span className="tk-muted">{item.instrument}</span>
            <time className="tk-muted" dateTime={item.publishedAt || undefined}>
              · {formatBeirutDateTime(item.publishedAt)}
            </time>
          </p>
          {state.status === 'loading' ? <SkeletonList rows={3} /> : null}
          {state.status === 'error' ? (
            <div className="analysis-reader__error" role="alert">
              <p>{resolveCopy('analysis.loadError')}</p>
              <button type="button" className="tk-btn tk-btn--outline tk-btn--sm" onClick={() => setAttempt((n) => n + 1)}>
                {resolveCopy('analysis.tryAgain')}
              </button>
            </div>
          ) : null}
          {state.status === 'ready'
            ? String(state.body || '')
                .split(/\n{2,}/)
                .filter((para) => para.trim())
                .map((para, index) => (
                  <p key={index} className="analysis-reader__para">{para.trim()}</p>
                ))
            : null}
        </article>
      ) : null}
    </Modal>
  );
}

function AnalysisPage() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.analysis);
  // ?instrument=XAUUSD (from the command bar) opens the page filtered to that market.
  const [instrument, setInstrument] = useState(
    () => new URLSearchParams(window.location.search).get('instrument')?.toUpperCase() || 'all'
  );
  const [open, setOpen] = useState(null);

  useEffect(() => {
    dispatch(fetchAnalysis({}));
  }, [dispatch]);

  const analyses = useMemo(() => (items || []).map(normalizeAnalysis), [items]);

  // ?read=<id> (from Today on Main) opens that analysis in the reader once the list is in.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('read');
    if (!wanted || open) return;
    const match = analyses.find((a) => String(a.id) === wanted || String(a.uuid) === wanted);
    if (match) setOpen(match);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analyses]);
  const counts = useMemo(() => {
    const map = { all: analyses.length };
    analyses.forEach((a) => {
      if (a.instrument) map[a.instrument] = (map[a.instrument] || 0) + 1;
    });
    return map;
  }, [analyses]);
  const instruments = useMemo(() => Object.keys(counts).filter((id) => id !== 'all').sort(), [counts]);
  const visible = instrument === 'all' ? analyses : analyses.filter((a) => a.instrument === instrument);

  return (
    <div className="page page--analysis">
      <header className="page-head page-head--stacked">
        <div>
          <h1 className="display display--page">{resolveCopy('analysis.title')}</h1>
          <p className="muted">{resolveCopy('analysis.subtitle')}</p>
        </div>
      </header>

      {instruments.length > 1 ? (
        <div className="segmented" role="group" aria-label={resolveCopy('analysis.instrument')}>
          {['all', ...instruments].map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={instrument === id}
              className={clsx('segmented__item', instrument === id && 'segmented__item--active')}
              onClick={() => setInstrument(id)}
            >
              {id === 'all' ? resolveCopy('signals.filter.all') : instrumentName(id)}
              <span className="segmented__count">{counts[id] || 0}</span>
            </button>
          ))}
        </div>
      ) : null}

      {error ? <p className="inline-alert inline-alert--danger">{error}</p> : null}

      {visible.length ? (
        <ul className="analysis-board">
          {visible.map((item, index) => {
            const fresh = isSameBeirutDay(item.publishedAt);
            return (
              <li key={item.id} className={clsx('analysis-tile-wrap', index === 0 && 'analysis-tile-wrap--lead')}>
                <button
                  type="button"
                  className={clsx('plane analysis-tile', index === 0 && 'analysis-tile--lead')}
                  onClick={() => setOpen(item)}
                >
                  <span className="analysis-tile__eyebrow">
                    <span className="analysis-tile__instrument">{instrumentName(item.instrument)}</span>
                    <span className="analysis-tile__code">{item.instrument}</span>
                    {fresh ? <span className="analysis-tile__fresh">{resolveCopy('calendar.today')}</span> : null}
                  </span>
                  <span className="analysis-tile__title">{item.title}</span>
                  <span className="analysis-tile__foot">
                    <time dateTime={item.publishedAt || undefined}>{formatBeirutDateTime(item.publishedAt)}</time>
                    <span className="analysis-tile__ago">{formatRelativeTime(item.publishedAt)}</span>
                    <span className="analysis-tile__cta" aria-hidden="true">{resolveCopy('analysis.read')} →</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : loading ? (
        <SkeletonList rows={4} />
      ) : (
        <div className="plane">
          <EmptyState title="analysis.empty" description="analysis.emptyBody" />
        </div>
      )}

      <AnalysisReader item={open} onClose={() => setOpen(null)} />
    </div>
  );
}

export default AnalysisPage;
