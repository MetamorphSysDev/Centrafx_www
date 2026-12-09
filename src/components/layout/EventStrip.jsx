import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMain } from '@/store/features/main/mainSlice';
import { formatBeirutTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const MAX_ITEMS = 4;

/**
 * Static strip of the latest publisher and circle events. It never scrolls and never shows prices,
 * so it can't be mistaken for a market ticker.
 */
function EventStrip() {
  const dispatch = useDispatch();
  const { data, loading } = useSelector((state) => state.main);

  useEffect(() => {
    if (!data && !loading) dispatch(fetchMain());
    // Load once for the shell; the home page refreshes it on its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items = useMemo(() => {
    if (!data) return [];
    const out = [];
    const signal = data.latestSignal;
    if (signal?.publishedAt || signal?.published_at) {
      const at = signal.updatedAt || signal.publishedAt || signal.published_at;
      out.push({
        key: `sig-${signal.id}`,
        at,
        who: signal.publisher || data.ib?.nickname || resolveCopy('tk.strip.publisher'),
        what: resolveCopy('tk.strip.signal', { instrument: signal.instrument || '' }),
      });
    }
    (data.announcements || []).forEach((item) => {
      out.push({
        key: `ann-${item.id}`,
        at: item.publishedAt,
        who: resolveCopy(item.source === 'ib' ? 'main.fromYourIb' : 'main.fromOrganization'),
        what: item.title,
      });
    });
    return out
      .filter((item) => item.at)
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, MAX_ITEMS);
  }, [data]);

  if (!items.length) return null;

  return (
    <div className="event-strip" role="region" aria-label={resolveCopy('tk.strip.label')}>
      <p className="event-strip__label">
        <span className="event-strip__dot" aria-hidden="true" />
        {resolveCopy('tk.strip.events')}
        <span className="event-strip__sub">{resolveCopy('tk.strip.notPrices')}</span>
      </p>
      <ol className="event-strip__list">
        {items.map((item) => (
          <li key={item.key} className="event-strip__item">
            <time dateTime={item.at}>{formatBeirutTime(item.at)}</time>
            <span className="event-strip__who">{item.who}</span>
            <span className="event-strip__what">{item.what}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default EventStrip;
