import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import { fetchBreakingNews, fetchNews } from '@/store/features/news/newsSlice';
import DataTable from '@/components/tables/DataTable';
import { formatDateTime } from '@/utils/helpers/date';

const COLUMNS = [
  { key: 'headline', labelKey: 'news.headline' },
  { key: 'source', labelKey: 'news.source' },
  {
    key: 'publishedAt',
    labelKey: 'news.publishedAt',
    render: (row) => formatDateTime(row.publishedAt),
  },
];

function NewsPage() {
  const dispatch = useDispatch();
  const news = useSelector((state) => state.news);

  useEffect(() => {
    dispatch(fetchBreakingNews({}));
    dispatch(fetchNews({}));
  }, [dispatch]);

  return (
    <div className="page page--list">
      <PageHeader title="news.title" subtitle="news.subtitle" />
      <section className="page__section card">
        <DataTable
          columns={COLUMNS}
          data={news.items}
          loading={news.loading}
          emptyMessage="news.empty"
          mobileCardTitle="headline"
        />
      </section>
    </div>
  );
}

export default NewsPage;
