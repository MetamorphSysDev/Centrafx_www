import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { ANALYSIS_EDITIONS as ANALYSIS_SLOTS } from '@/app/constants/app-constants';
import { useBeirutClock } from '@/hooks/useBeirutClock';
import { beirutMinutesOfDay, formatBeirutTime, isSameBeirutDay } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

// Rail positions snap to 5-minute steps; the stylesheet generates one class per
// step (.rail-at-N / .rail-w-N, N = 0–287) so no inline style is needed.
const STEP_MINUTES = 5;
const DAY_MINUTES = 1440;
const HOUR_TICKS = [0, 3, 6, 9, 12, 15, 18, 21];
const TICK_HIDE_WINDOW = 30;
// Phones open the scrolled rail a little behind "now" so the last analysis slot stays in view.
const SCROLL_LOOKBACK = 180;

const stepOf = (minutes) => Math.min(287, Math.max(0, Math.floor(minutes / STEP_MINUTES)));
const pad = (n) => String(n).padStart(2, '0');

/**
 * The 24-hour Beirut session: now line, analysis publication slots and today's
 * calendar events. Scrolls horizontally on phones and opens near "now".
 */
function SessionRail({ events = [], className }) {
  const now = useBeirutClock();
  const nowMinutes = beirutMinutesOfDay(now);
  const scrollRef = useRef(null);
  const didScrollRef = useRef(false);
  const todaysEvents = events.filter((event) => event?.startsAt && isSameBeirutDay(event.startsAt, now));

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || didScrollRef.current || el.scrollWidth <= el.clientWidth) return;
    didScrollRef.current = true;
    const focus = Math.max(0, nowMinutes - SCROLL_LOOKBACK);
    const offset = Math.max(0, (focus / DAY_MINUTES) * el.scrollWidth - el.clientWidth / 2);
    // In right-to-left layouts the rail starts at the right edge and scrollLeft runs negative.
    el.scrollLeft = getComputedStyle(el).direction === 'rtl' ? -offset : offset;
  }, [nowMinutes]);

  return (
    <section className={clsx('session-rail', className)} aria-label={resolveCopy('session.title')}>
      <div className="session-rail__head">
        <span className="session-rail__title">{resolveCopy('session.title')}</span>
        <time className="session-rail__clock" dateTime={now.toISOString()}>
          {formatBeirutTime(now)}
          <span className="session-rail__zone">{resolveCopy('session.zone')}</span>
        </time>
      </div>

      <div className="session-rail__scroll" ref={scrollRef}>
        <ol className="session-rail__track">
          <li className={clsx('session-rail__past', `rail-w-${stepOf(nowMinutes)}`)} aria-hidden="true" />

          {HOUR_TICKS.map((hour) => (
            <li
              key={`tick-${hour}`}
              className={clsx(
                'session-rail__tick',
                `rail-at-${stepOf(hour * 60)}`,
                Math.abs(hour * 60 - nowMinutes) < TICK_HIDE_WINDOW && 'session-rail__tick--near-now'
              )}
              aria-hidden="true"
            >
              <span>{pad(hour)}</span>
            </li>
          ))}

          {ANALYSIS_SLOTS.map((slot) => (
            <li
              key={slot.id}
              className={clsx(
                'session-rail__slot',
                `rail-at-${stepOf(slot.minutes)}`,
                slot.minutes <= nowMinutes && 'session-rail__slot--done'
              )}
            >
              <span className="session-rail__label">
                {resolveCopy('session.analysis')} {slot.label}
              </span>
            </li>
          ))}

          {todaysEvents.map((event) => {
            const minutes = beirutMinutesOfDay(event.startsAt);
            return (
              <li
                key={event.id}
                className={clsx(
                  'session-rail__event',
                  `session-rail__event--${event.impact || 'medium'}`,
                  `rail-at-${stepOf(minutes)}`,
                  minutes <= nowMinutes && 'session-rail__event--done',
                  minutes > DAY_MINUTES - 240 && 'session-rail__event--end'
                )}
              >
                <span className="session-rail__label">
                  {formatBeirutTime(event.startsAt)} · {event.title}
                </span>
              </li>
            );
          })}

          <li className={clsx('session-rail__now', `rail-at-${stepOf(nowMinutes)}`)}>
            <span className="sr-only">{resolveCopy('session.now')}</span>
          </li>
        </ol>
      </div>
    </section>
  );
}

export default SessionRail;
