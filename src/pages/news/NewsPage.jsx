import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import SectionTabs from '@/components/common/SectionTabs';
import EmptyState from '@/components/common/EmptyState';
import { fetchNews } from '@/store/features/news/newsSlice';
import { NEWS_INSTRUMENT_FILTERS, NEWS_SECTION_TABS } from '@/app/constants/app-constants';
import { normalizeNewsList } from '@/utils/news/normalizeNews';
import { formatBeirutDateTime, formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { summaryWithoutTitle } from '@/utils/helpers/format';
import SkeletonList from '@/components/common/SkeletonList';

function Dateline({ item }) {
  return (
    <p className="story__dateline">
      {item.source ? <span className="story__source">{item.source}</span> : null}
      <time dateTime={item.publishedAt || undefined} title={formatBeirutDateTime(item.publishedAt)}>
        {formatRelativeTime(item.publishedAt)}
      </time>
    </p>
  );
}

function SourceLink({ url }) {
  if (!url) return null;
  return (
    <a className="btn btn-ghost btn-sm story__link" href={url} target="_blank" rel="noopener noreferrer">
      {resolveCopy('news.readSource')}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}

function Story({ item, lead = false }) {
  return (
    <article className={clsx('story', lead && 'story--lead')}>
      <Dateline item={item} />
      {lead ? <h2 className="story__title">{item.title}</h2> : <h3 className="story__title">{item.title}</h3>}
      {item.correction ? (
        <p className="story__correction">
          <strong>{resolveCopy('news.correction')}</strong> {item.correction}
        </p>
      ) : null}
      {summaryWithoutTitle(item.title, item.summary) ? (
        <p className="story__summary">{summaryWithoutTitle(item.title, item.summary)}</p>
      ) : null}
      <SourceLink url={item.url} />
    </article>
  );
}

function NewsPage() {
  const dispatch = useDispatch();
  const { items: rawItems, loading, error } = useSelector((state) => state.news);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    dispatch(fetchNews({ pageSize: 30 }));
  }, [dispatch]);

  const items = useMemo(() => normalizeNewsList(rawItems), [rawItems]);
  const counts = useMemo(() => {
    const map = { all: items.length };
    items.forEach((item) => item.instruments.forEach((id) => (map[id] = (map[id] || 0) + 1)));
    return map;
  }, [items]);
  const visible = filter === 'all' ? items : items.filter((item) => item.instruments.includes(filter));
  const [lead, ...briefs] = visible;

  return (
    <div className="page page--news">
      <header className="page-masthead">
        <SectionTabs tabs={NEWS_SECTION_TABS} labelKey="news.title" />
        <h1 className="display display--page">{resolveCopy('news.breakingTitle')}</h1>
        <p className="page-masthead__dek">{resolveCopy('news.breakingDek')}</p>
      </header>

      <div className="segmented" role="group" aria-label={resolveCopy('news.filterLabel')}>
        {NEWS_INSTRUMENT_FILTERS.map((option) => {
          const count = counts[option.id] || 0;
          return (
            <button
              key={option.id}
              type="button"
              className={clsx('segmented__item', filter === option.id && 'segmented__item--active')}
              aria-pressed={filter === option.id}
              disabled={count === 0 && filter !== option.id}
              onClick={() => setFilter(option.id)}
            >
              {resolveCopy(option.labelKey)}
              <span className="segmented__count">{count}</span>
            </button>
          );
        })}
      </div>

      {error ? <p className="inline-alert inline-alert--danger">{resolveCopy('news.unavailable')}</p> : null}

      {lead ? (
        <div className="news-sheet">
          <div className="plane news-sheet__lead">
            <Story item={lead} lead />
          </div>
          {briefs.length ? (
            <div className="news-sheet__briefs">
              {briefs.map((item) => (
                <Story key={item.id} item={item} />
              ))}
            </div>
          ) : null}
        </div>
      ) : loading ? (
        <SkeletonList rows={4} />
      ) : (
        <div className="plane">
          <EmptyState title="news.empty" description="news.emptyBody" />
        </div>
      )}
    </div>
  );
}

export default NewsPage;
