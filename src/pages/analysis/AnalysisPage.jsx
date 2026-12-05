import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import { fetchAnalysis } from '@/store/features/analysis/analysisSlice';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function AnalysisPage() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((state) => state.analysis);

  useEffect(() => {
    dispatch(fetchAnalysis({}));
  }, [dispatch]);

  return (
    <div className="page">
      <PageHeader title="analysis.title" />
      <section className="analysis-grid">
        {items.map((item) => (
          <article key={item.id} className="card analysis-card">
            <p className="card__eyebrow">{item.pair}</p>
            <h3>{item.title}</h3>
            <p>{item.summary}</p>
            <footer className="text-muted">{formatDateTime(item.publishedAt)}</footer>
          </article>
        ))}
        {!loading && !items.length ? (
          <p className="text-muted">{resolveCopy('common.noRecords')}</p>
        ) : null}
      </section>
    </div>
  );
}

export default AnalysisPage;