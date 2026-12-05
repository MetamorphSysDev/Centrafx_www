import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import { fetchMain } from '@/store/features/main/mainSlice';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/app/constants/app-constants';
import { greetingTimeOfDay, formatNumber } from '@/utils/helpers/format';
import { formatCountdown, formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function MainPage() {
  const dispatch = useDispatch();
  const { actor } = useAuth();
  const { data, loading } = useSelector((state) => state.main);
  const [countdown, setCountdown] = useState('—');

  useEffect(() => {
    dispatch(fetchMain());
  }, [dispatch]);

  useEffect(() => {
    const next = data?.nextEvent?.startsAt;
    if (!next) return undefined;
    const tick = () => setCountdown(formatCountdown(next));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [data?.nextEvent?.startsAt]);

  const name = actor?.name || actor?.email || 'Trader';
  const greeting = resolveCopy('main.greeting', {
    timeOfDay: greetingTimeOfDay(),
    name,
  });

  return (
    <div className="page page--main">
      <PageHeader title={greeting} subtitle="brand.tagline" />

      <div className="main-dashboard">
        <section className="card main-dashboard__hero">
          <p className="card__eyebrow">{resolveCopy('main.yourIb')}</p>
          <h2>{data?.ib?.name || '—'}</h2>
          <p className="text-muted">{data?.ib?.tagline || resolveCopy('brand.tagline')}</p>
        </section>

        <section className="card">
          <div className="card__head">
            <h3>{resolveCopy('main.announcements')}</h3>
            <Link to={ROUTES.NEWS}>{resolveCopy('common.viewAll')}</Link>
          </div>
          <ul className="stack-list">
            {(data?.announcements || []).slice(0, 3).map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>
                <span className="text-muted">{formatDateTime(item.publishedAt)}</span>
              </li>
            ))}
            {!loading && !(data?.announcements || []).length ? (
              <li className="text-muted">{resolveCopy('common.noRecords')}</li>
            ) : null}
          </ul>
        </section>

        <section className="card">
          <div className="card__head">
            <h3>{resolveCopy('main.featuredNews')}</h3>
            <Link to={ROUTES.NEWS}>{resolveCopy('common.viewAll')}</Link>
          </div>
          <article className="featured-news">
            <h4>{data?.featuredNews?.title || '—'}</h4>
            <p>{data?.featuredNews?.summary || ''}</p>
          </article>
        </section>

        <section className="card card--accent">
          <p className="card__eyebrow">{resolveCopy('main.nextEvent')}</p>
          <h3>{data?.nextEvent?.title || '—'}</h3>
          <p className="countdown">{resolveCopy('main.countdown', { time: countdown })}</p>
        </section>

        <section className="card">
          <div className="card__head">
            <h3>{resolveCopy('main.latestSignal')}</h3>
            <Link to={ROUTES.SIGNALS}>{resolveCopy('common.viewAll')}</Link>
          </div>
          {data?.latestSignal ? (
            <p>
              <strong>{data.latestSignal.pair}</strong> {data.latestSignal.direction} @{' '}
              {formatNumber(data.latestSignal.entry)} — {data.latestSignal.notes}
            </p>
          ) : (
            <p className="text-muted">{resolveCopy('common.noRecords')}</p>
          )}
        </section>
      </div>
    </div>
  );
}

export default MainPage;