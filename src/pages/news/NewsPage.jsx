import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchBreakingNews, fetchNews } from '@/store/features/news/newsSlice';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'breaking', label: 'Breaking' },
  { id: 'fx', label: 'FX' },
  { id: 'metals', label: 'Metals' },
];

function normalizeNews(items) {
  return (items || []).map((item, index) => ({
    id: item.id || `news-${index}`,
    headline: item.headline || item.title || 'Untitled',
    source: item.source || 'Desk',
    summary: item.summary || item.body || '',
    publishedAt: item.publishedAt,
    breaking: Boolean(item.breaking),
    sentiment: item.sentiment || null,
    pairs: item.pairs || item.symbols || [],
  }));
}

function NewsPage() {
  const dispatch = useDispatch();
  const news = useSelector((state) => state.news);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    dispatch(fetchBreakingNews({}));
    dispatch(fetchNews({}));
  }, [dispatch]);

  const items = useMemo(() => {
    const breakingRaw = Array.isArray(news.data) ? news.data : news.data?.items || [];
    const fromApi = normalizeNews([
      ...breakingRaw.map((item) => ({ ...item, breaking: true })),
      ...(news.items || []),
    ]);
    const deduped = [];
    const seen = new Set();
    for (const item of fromApi) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      deduped.push(item);
    }
    return deduped;
  }, [news.data, news.items]);

  const filtered = useMemo(() => {
    if (filter === 'breaking') return items.filter((item) => item.breaking);
    if (filter === 'fx') {
      return items.filter((item) =>
        (item.pairs || []).some((p) => /USD|EUR|GBP|JPY|AUD|CAD|CHF|NZD/i.test(p) && !/XAU|XAG|GOLD/i.test(p))
      );
    }
    if (filter === 'metals') {
      return items.filter((item) => (item.pairs || []).some((p) => /XAU|XAG|GOLD/i.test(p)));
    }
    return items;
  }, [items, filter]);

  const hero = filtered.find((item) => item.breaking) || filtered[0];
  const feed = filtered.filter((item) => item.id !== hero?.id);

  return (
    <div className="page page--news">
      <div className="page-head">
        <div>
          <h3>{resolveCopy('news.title')}</h3>
          <p>Headlines that can move the tape.</p>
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

      {hero ? (
        <article className="news-hero panel">
          <div className="news-hero__meta">
            {hero.breaking ? <span className="badge badge--sell">BREAKING</span> : null}
            <span className="mono tiny">
              {hero.source} · {formatRelativeTime(hero.publishedAt)}
            </span>
          </div>
          <h3>{hero.headline}</h3>
          <p>{hero.summary}</p>
          {hero.pairs?.length ? (
            <div className="tag-row">
              {hero.pairs.map((pair) => (
                <span className="pair-pill" key={pair}>
                  {pair}
                </span>
              ))}
            </div>
          ) : null}
        </article>
      ) : (
        <p className="muted">
          {news.loading ? resolveCopy('common.loading') : resolveCopy('news.empty')}
        </p>
      )}

      <div className="news-feed">
        {feed.map((item) => {
          const railClass =
            item.breaking || item.sentiment === 'bull'
              ? 'news-item__rail--hot'
              : item.sentiment === 'bear'
                ? 'news-item__rail--bear'
                : '';
          return (
            <article className="news-item" key={item.id}>
              <div className={`news-item__rail ${railClass}`.trim()} />
              <div className="news-item__body">
                <div className="news-item__top">
                  <span className="source">{item.source}</span>
                  <span className="mono tiny">{formatRelativeTime(item.publishedAt)}</span>
                </div>
                <strong>{item.headline}</strong>
                <p className="muted">{item.summary}</p>
                <div className="tag-row">
                  {(item.pairs || []).map((pair) => (
                    <span className="pair-pill" key={pair}>
                      {pair}
                    </span>
                  ))}
                  {item.sentiment === 'bull' ? (
                    <span className="sentiment sentiment--bull">Bullish</span>
                  ) : null}
                  {item.sentiment === 'bear' ? (
                    <span className="sentiment sentiment--bear">Bearish</span>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default NewsPage;
