import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import { fetchCalendar, fetchReminders } from '@/store/features/calendar/calendarSlice';
import ReminderButton from '@/components/calendar/ReminderButton';
import SessionRail from '@/components/session/SessionRail';
import SectionTabs from '@/components/common/SectionTabs';
import EmptyState from '@/components/common/EmptyState';
import { API_ROUTES, NEWS_SECTION_TABS } from '@/app/constants/app-constants';
import { beirutDayKey, formatBeirutDay, formatBeirutTime, startOfBeirutDayIso } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { cfxApi } from '@/utils/api/clients';
import { parsePaginatedResponse } from '@/utils/helpers/api';
import { fetchAllPages } from '@/utils/helpers/pages';

const REGIONS = ['all', 'US', 'EU'];
const IMPACT_FILTERS = ['all', 'high'];
const VISIBLE_IMPACTS = new Set(['medium', 'high']);

function normalizeEvent(row) {
  return {
    id: row.uuid ?? row.id,
    title: row.title,
    countryCode: row.country_code ?? row.countryCode ?? null,
    currency: row.currency ?? null,
    impact: String(row.impact || 'low').toLowerCase(),
    startsAt: row.event_at ?? row.startsAt ?? null,
    actual: row.actual_value ?? row.actual ?? null,
    forecast: row.forecast_value ?? row.forecast ?? null,
    previous: row.previous_value ?? row.previous ?? null,
  };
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
    <div className="cal-filter">
      <span className="cal-filter__label" aria-hidden="true">{resolveCopy(labelKey)}</span>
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
    </div>
  );
}

function CalendarPage() {
  const dispatch = useDispatch();
  const accessToken = useSelector((state) => state.auth.data?.accessToken);
  const { error } = useSelector((state) => state.calendar);
  const [region, setRegion] = useState('all');
  const [impact, setImpact] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const todayKey = beirutDayKey(new Date());

  useEffect(() => {
    dispatch(fetchReminders());
  }, [dispatch]);

  useEffect(() => {
    if (!accessToken) {
      setItems([]);
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    const from = startOfBeirutDayIso();
    setLoading(true);
    dispatch(fetchCalendar({ from, pageSize: 100, page: 1 }));
    fetchAllPages(({ page, pageSize }) =>
      cfxApi(accessToken)
        .get(API_ROUTES.CALENDAR, { params: { from, page, pageSize } })
        .then(parsePaginatedResponse)
    )
      .then((result) => {
        if (cancelled) return;
        setItems((result.items || []).map(normalizeEvent));
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, dispatch, todayKey]);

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
          {region !== 'all' || impact !== 'all' ? (
            <EmptyState
              title="calendar.emptyFiltered"
              description="calendar.emptyFilteredBody"
              action={
                <button
                  type="button"
                  className="tk-btn tk-btn--outline tk-btn--sm"
                  onClick={() => {
                    setRegion('all');
                    setImpact('all');
                  }}
                >
                  {resolveCopy('calendar.clearFilters')}
                </button>
              }
            />
          ) : (
            <EmptyState title="calendar.empty" description="calendar.emptyBody" />
          )}
        </div>
      )}
    </div>
  );
}

export default CalendarPage;
