import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import { fetchCalendar, fetchReminders } from '@/store/features/calendar/calendarSlice';
import ReminderButton from '@/components/calendar/ReminderButton';
import SessionRail from '@/components/session/SessionRail';
import SectionTabs from '@/components/common/SectionTabs';
import EmptyState from '@/components/common/EmptyState';
import { NEWS_SECTION_TABS } from '@/app/constants/app-constants';
import { beirutDayKey, beirutMinutesOfDay, formatBeirutDay, formatBeirutTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

const REGIONS = ['all', 'US', 'EU'];
const IMPACT_FILTERS = ['all', 'high'];
const VISIBLE_IMPACTS = new Set(['medium', 'high']);

/** Midnight in Beirut today. Beirut's offset is whole hours, so seconds and milliseconds match UTC. */
function startOfBeirutTodayIso() {
  const now = new Date();
  const elapsedMs = (beirutMinutesOfDay(now) * 60 + now.getUTCSeconds()) * 1000 + now.getUTCMilliseconds();
  return new Date(now.getTime() - elapsedMs).toISOString();
}

function Figure({ labelKey, value }) {
  const missing = value === null || value === undefined || value === '';
  return (
    <div className={clsx('cal-event__figure', missing && 'cal-event__figure--missing')}>
      <dt>{resolveCopy(labelKey)}</dt>
      <dd>{missing ? resolveCopy('calendar.notReleased') : value}</dd>
    </div>
  );
}

function FilterGroup({ labelKey, options, value, onChange, copyPrefix }) {
  return (
    <div className="segmented" role="group" aria-label={resolveCopy(labelKey)}>
      {options.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          className={clsx('segmented__item', value === id && 'segmented__item--active')}
          onClick={() => onChange(id)}
        >
          {resolveCopy(`${copyPrefix}.${id}`)}
        </button>
      ))}
    </div>
  );
}

function CalendarPage() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.calendar);
  const [region, setRegion] = useState('all');
  const [impact, setImpact] = useState('all');

  useEffect(() => {
    dispatch(fetchCalendar({ from: startOfBeirutTodayIso(), pageSize: 100 }));
    dispatch(fetchReminders());
  }, [dispatch]);

  const events = useMemo(
    () =>
      (items || []).filter((event) => {
        if (!VISIBLE_IMPACTS.has(event.impact)) return false;
        if (!['US', 'EU'].includes(event.countryCode)) return false;
        if (region !== 'all' && event.countryCode !== region) return false;
        if (impact === 'high' && event.impact !== 'high') return false;
        return true;
      }),
    [items, region, impact]
  );

  const days = useMemo(() => {
    const groups = new Map();
    events.forEach((event) => {
      const key = beirutDayKey(event.startsAt);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(event);
    });
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [events]);

  const todayKey = beirutDayKey(new Date());
  const todaysEvents = useMemo(
    () => events.filter((event) => beirutDayKey(event.startsAt) === todayKey),
    [events, todayKey]
  );

  return (
    <div className="page page--calendar">
      <header className="page-masthead">
        <SectionTabs tabs={NEWS_SECTION_TABS} labelKey="news.title" />
        <h1 className="display display--page">{resolveCopy('calendar.title')}</h1>
        <p className="page-masthead__dek">{resolveCopy('calendar.subtitleWithZone')}</p>
      </header>

      <div className="page-toolbar">
        <div className="cal-filters">
          <FilterGroup
            labelKey="calendar.currency"
            options={REGIONS}
            value={region}
            onChange={setRegion}
            copyPrefix="calendar.region"
          />
          <FilterGroup
            labelKey="calendar.impact"
            options={IMPACT_FILTERS}
            value={impact}
            onChange={setImpact}
            copyPrefix="calendar.impactFilter"
          />
        </div>
      </div>

      <SessionRail events={todaysEvents} />

      {error ? <p className="inline-alert inline-alert--danger">{error}</p> : null}

      {days.length ? (
        <div className="cal-days">
          {days.map(([key, dayEvents]) => (
            <section key={key} className="cal-day" aria-labelledby={`cal-day-${key}`}>
              <h2 id={`cal-day-${key}`} className="cal-day__title">
                {key === todayKey ? resolveCopy('calendar.today') : formatBeirutDay(dayEvents[0].startsAt)}
              </h2>
              <ul className="cal-day__list">
                {dayEvents.map((event) => (
                  <li key={event.id} className={clsx('cal-event', `cal-event--${event.impact}`)}>
                    <time className="cal-event__time" dateTime={event.startsAt}>
                      {formatBeirutTime(event.startsAt)}
                    </time>
                    <div className="cal-event__main">
                      <p className="cal-event__title">
                        <span className="pill pill--muted">{event.currency || event.countryCode}</span>
                        <span className="cal-event__name">{event.title}</span>
                      </p>
                      <dl className="cal-event__figures">
                        <Figure labelKey="calendar.actual" value={event.actual} />
                        <Figure labelKey="calendar.forecast" value={event.forecast} />
                        <Figure labelKey="calendar.previous" value={event.previous} />
                      </dl>
                    </div>
                    <div className="cal-event__side">
                      <span className={clsx('pill', `pill--impact-${event.impact}`)}>
                        {resolveCopy(`calendar.impact.${event.impact}`)}
                      </span>
                      <ReminderButton event={event} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : loading ? (
        <p className="muted empty-line">{resolveCopy('common.loading')}</p>
      ) : (
        <div className="plane">
          <EmptyState title="calendar.empty" />
        </div>
      )}
    </div>
  );
}

export default CalendarPage;
