import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES, ROUTES } from '@/app/constants/app-constants';
import { normalizeSignal } from '@/utils/signals/normalizeSignal';
import { formatBeirutTime, isSameBeirutDay, startOfBeirutDayIso } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

// Analysis editions are scheduled at these Beirut times (minutes after midnight).
const EDITIONS = [
  { minutes: 90, key: 'tk.today.editionMorning' },
  { minutes: 930, key: 'tk.today.editionAfternoon' },
];

const ICONS = {
  event: 'M4 6h12M4 10h12M4 14h7',
  analysis: 'M4 15l4-5 3 3 5-7',
  edition: 'M4 15l4-5 3 3 5-7',
  signal: 'M11 2 4 11h5l-1 7 7-9h-5z',
  update: 'M4 10a6 6 0 1 0 2-4.5M4 3v3h3',
  notice: 'M4 8v4l9 4V4zM13 8h3',
};

function rowsOf(body) {
  const data = body?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

/** Today's analyses and signals, fetched quietly for the timeline (they are not the pages' own lists). */
function useTodayFeed() {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [feed, setFeed] = useState({ analyses: [], signals: [], ready: false });

  useEffect(() => {
    let alive = true;
    const api = cfxApi(token);
    Promise.allSettled([
      api.get(API_ROUTES.ANALYSIS, { params: { page: 1, pageSize: 30 } }),
      api.get(API_ROUTES.SIGNALS, { params: { page: 1, pageSize: 30 } }),
    ]).then(([a, s]) => {
      if (!alive) return;
      setFeed({
        analyses: a.status === 'fulfilled' ? rowsOf(a.value?.data) : [],
        signals: s.status === 'fulfilled' ? rowsOf(s.value?.data) : [],
        ready: true,
      });
    });
    return () => {
      alive = false;
    };
  }, [token]);

  return feed;
}

/**
 * Today: the Beirut trading day as one timeline. What already happened sits above the "now" line
 * (analysis published, signals and their updates, notices); what is coming sits below it
 * (releases, the next analysis edition). Every entry links to where you act on it.
 */
function TodayTimeline({ events = [], updates = [], updatesSignal = null, announcements = [] }) {
  const feed = useTodayFeed();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const items = useMemo(() => {
    const list = [];
    const dayStart = new Date(startOfBeirutDayIso(new Date(now))).getTime();

    events.forEach((event) => {
      if (!event?.startsAt || !isSameBeirutDay(event.startsAt, new Date(now))) return;
      if (event.impact === 'low') return; // low-impact releases stay on the Calendar page
      list.push({
        id: `e-${event.id}`,
        kind: 'event',
        at: event.startsAt,
        title: event.title,
        meta: [event.countryCode, event.impact ? resolveCopy(`calendar.impact.${event.impact}`) : null]
          .filter(Boolean)
          .join(' · '),
        tone: event.impact === 'high' ? 'hot' : null,
        href: ROUTES.CALENDAR,
      });
    });

    const analysesToday = feed.analyses.filter((row) => isSameBeirutDay(row.published_at ?? row.publishedAt, new Date(now)));
    analysesToday.forEach((row) => {
      const id = row.uuid ?? row.id;
      list.push({
        id: `a-${id}`,
        kind: 'analysis',
        at: row.published_at ?? row.publishedAt,
        title: row.title,
        meta: resolveCopy('tk.today.analysis'),
        href: `${ROUTES.ANALYSIS}?read=${encodeURIComponent(id)}`,
      });
    });

    EDITIONS.forEach((edition) => {
      const at = dayStart + edition.minutes * 60 * 1000;
      if (at <= now) return;
      list.push({
        id: `ed-${edition.minutes}`,
        kind: 'edition',
        at: new Date(at).toISOString(),
        title: resolveCopy(edition.key),
        meta: resolveCopy('tk.today.scheduled'),
        href: ROUTES.ANALYSIS,
      });
    });

    feed.signals.forEach((raw) => {
      const signal = normalizeSignal(raw);
      if (!signal || !isSameBeirutDay(signal.publishedAt, new Date(now))) return;
      list.push({
        id: `s-${signal.id}`,
        kind: 'signal',
        at: signal.publishedAt,
        title: `${signal.instrument} · ${signal.orderTypeLabel}`,
        meta: signal.publisher ? resolveCopy('tk.today.from', { name: signal.publisher }) : resolveCopy('tk.today.signal'),
        tone: signal.side,
        href: `${ROUTES.SIGNALS}?signal=${encodeURIComponent(signal.id)}`,
      });
    });

    updates.forEach((u) => {
      if (!u?.at || !isSameBeirutDay(u.at, new Date(now))) return;
      list.push({
        id: `u-${u.id}`,
        kind: 'update',
        at: u.at,
        title: `${updatesSignal?.instrument ? `${updatesSignal.instrument} · ` : ''}${resolveCopy(u.titleKey)}`,
        meta: u.from && u.to ? `${u.from} → ${u.to}` : resolveCopy('tk.today.update'),
        href: updatesSignal?.id ? `${ROUTES.SIGNALS}?signal=${encodeURIComponent(updatesSignal.id)}` : ROUTES.SIGNALS,
      });
    });

    announcements.forEach((item) => {
      if (!item?.publishedAt || !isSameBeirutDay(item.publishedAt, new Date(now))) return;
      list.push({
        id: `n-${item.id}`,
        kind: 'notice',
        at: item.publishedAt,
        title: item.title,
        meta: resolveCopy('tk.today.notice'),
        href: null,
      });
    });

    return list
      .filter((item) => item.at && Number.isFinite(new Date(item.at).getTime()))
      .sort((a, b) => new Date(a.at) - new Date(b.at));
  }, [events, feed, updates, updatesSignal, announcements, now]);

  const past = items.filter((item) => new Date(item.at).getTime() <= now);
  const ahead = items.filter((item) => new Date(item.at).getTime() > now);

  const renderItem = (item, state) => {
    const content = (
      <>
        <time className="today__time" dateTime={item.at}>{formatBeirutTime(item.at)}</time>
        <span className="today__node" aria-hidden="true">
          <svg viewBox="0 0 20 20">
            <path d={ICONS[item.kind]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="today__body">
          <span className="today__title" dir="auto">{item.title}</span>
          {item.meta ? <span className="today__meta">{item.meta}</span> : null}
        </span>
      </>
    );
    return (
      <li key={item.id} className={clsx('today__item', `today__item--${item.kind}`, `today__item--${state}`, item.tone && `today__item--${item.tone}`)}>
        {item.href ? (
          <Link className="today__link" to={item.href}>
            {content}
          </Link>
        ) : (
          <div className="today__link">{content}</div>
        )}
      </li>
    );
  };

  return (
    <section className="today" aria-labelledby="today-title">
      <header className="today__head">
        <h2 id="today-title" className="today__heading">{resolveCopy('tk.today.title')}</h2>
        <span className="today__count">
          {resolveCopy('tk.today.summary', { done: past.length, ahead: ahead.length })}
        </span>
      </header>

      {!feed.ready && !items.length ? (
        <div className="today__loading" aria-busy="true">
          <span className="tk-skel tk-skel--line" />
          <span className="tk-skel tk-skel--line" />
          <span className="tk-skel tk-skel--short" />
        </div>
      ) : (
        <ol className="today__list">
          {past.length ? past.map((item) => renderItem(item, 'past')) : (
            <li className="today__quiet">{resolveCopy('tk.today.quiet')}</li>
          )}
          <li className="today__now" aria-label={resolveCopy('tk.today.nowAria', { time: formatBeirutTime(new Date(now)) })}>
            <span className="today__now-time">{formatBeirutTime(new Date(now))}</span>
            <span className="today__now-line" aria-hidden="true" />
            <span className="today__now-label">{resolveCopy('tk.today.now')}</span>
          </li>
          {ahead.length ? ahead.map((item) => renderItem(item, 'ahead')) : (
            <li className="today__quiet">{resolveCopy('tk.today.nothingAhead')}</li>
          )}
        </ol>
      )}
    </section>
  );
}

export default TodayTimeline;
