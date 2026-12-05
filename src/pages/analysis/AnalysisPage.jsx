import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAnalysis } from '@/store/features/analysis/analysisSlice';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'fx', label: 'FX' },
  { id: 'metals', label: 'Metals' },
];

const STRUCT = {
  fade: {
    className: '',
    band: 'M0 18 H180 M0 38 H180',
    line: 'M0 32 L20 28 L40 34 L60 30 L80 26 L100 29 L120 22 L140 24 L160 20 L180 23',
  },
  bull: {
    className: 'mini-struct--up',
    band: 'M0 40 H180',
    line: 'M0 42 L25 38 L50 34 L75 30 L100 26 L125 20 L150 16 L180 10',
  },
  bear: {
    className: 'mini-struct--down',
    band: 'M0 16 H180',
    line: 'M0 12 L25 16 L50 20 L75 24 L100 30 L125 28 L150 36 L180 40',
  },
};

function biasOf(item) {
  const raw = String(item.bias || item.direction || 'fade').toLowerCase();
  if (raw.includes('bull') || raw === 'buy') return 'bull';
  if (raw.includes('bear') || raw === 'sell') return 'bear';
  return 'fade';
}

function AnalysisPage() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((state) => state.analysis);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    dispatch(fetchAnalysis({}));
  }, [dispatch]);

  const cards = useMemo(() => {
    return (items || []).filter((item) => {
      const pair = String(item.pair || '');
      if (filter === 'fx') return !/XAU|XAG|GOLD/i.test(pair);
      if (filter === 'metals') return /XAU|XAG|GOLD/i.test(pair);
      return true;
    });
  }, [items, filter]);

  return (
    <div className="page page--analysis">
      <div className="page-head">
        <div>
          <h3>{resolveCopy('analysis.title')}</h3>
          <p>Desk briefs and technical reads.</p>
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

      <div className="grid-3">
        {cards.map((item) => {
          const bias = biasOf(item);
          const struct = STRUCT[bias] || STRUCT.fade;
          return (
            <article className="panel analysis-card analysis-card--rich" key={item.id}>
              <div className="analysis-card__top">
                <span className="pair-tag">{item.pair}</span>
                <span className={`bias bias--${bias}`}>{bias.toUpperCase()}</span>
              </div>
              <h4>{item.title}</h4>
              <svg
                className={`mini-struct ${struct.className}`.trim()}
                viewBox="0 0 180 54"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path className="mini-struct__band" d={struct.band} />
                <path className="mini-struct__line" d={struct.line} />
              </svg>
              <p>{item.summary}</p>
              <div className="level-row">
                <span>
                  Supply <strong>{item.supply || item.resistance || '—'}</strong>
                </span>
                <span>
                  Demand <strong>{item.demand || item.support || '—'}</strong>
                </span>
              </div>
              <span className="meta">
                Published {formatRelativeTime(item.publishedAt)}
                {item.provider ? ` · ${item.provider}` : ''}
              </span>
            </article>
          );
        })}
      </div>

      {!cards.length ? (
        <p className="muted">
          {loading ? resolveCopy('common.loading') : resolveCopy('common.noRecords')}
        </p>
      ) : null}
    </div>
  );
}

export default AnalysisPage;
