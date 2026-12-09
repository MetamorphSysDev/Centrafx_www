import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import EmptyState from '@/components/common/EmptyState';
import { fetchAnalysis } from '@/store/features/analysis/analysisSlice';
import { formatBeirutDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function normalizeAnalysis(row) {
  return {
    id: row.uuid ?? row.id,
    title: row.title,
    instrument: String(row.instrument ?? row.pair ?? '').toUpperCase(),
    publishedAt: row.published_at ?? row.publishedAt ?? null,
  };
}

function AnalysisPage() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.analysis);
  const [instrument, setInstrument] = useState('all');

  useEffect(() => {
    dispatch(fetchAnalysis({}));
  }, [dispatch]);

  const analyses = useMemo(() => (items || []).map(normalizeAnalysis), [items]);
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
              {id === 'all' ? resolveCopy('signals.filter.all') : id}
              <span className="segmented__count">{counts[id] || 0}</span>
            </button>
          ))}
        </div>
      ) : null}

      {error ? <p className="inline-alert inline-alert--danger">{error}</p> : null}

      {visible.length ? (
        <ul className="analysis-board">
          {visible.map((item) => (
            <li key={item.id} className="plane analysis-tile">
              <span className="analysis-tile__instrument">{item.instrument}</span>
              <h2 className="analysis-tile__title">{item.title}</h2>
              <time className="analysis-tile__time" dateTime={item.publishedAt || undefined}>
                {formatBeirutDateTime(item.publishedAt)}
              </time>
            </li>
          ))}
        </ul>
      ) : loading ? (
        <p className="muted empty-line">{resolveCopy('common.loading')}</p>
      ) : (
        <div className="plane">
          <EmptyState title="analysis.empty" description="analysis.emptyBody" />
        </div>
      )}
    </div>
  );
}

export default AnalysisPage;
