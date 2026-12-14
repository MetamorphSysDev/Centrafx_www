import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { fetchMain } from '@/store/features/main/mainSlice';
import { fetchCalendar, fetchReminders } from '@/store/features/calendar/calendarSlice';
import SessionRail from '@/components/session/SessionRail';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { useSignalDetail } from '@/hooks/useSignalDetail';
import { CHAT_ACTOR_TYPES, ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import ReminderButton from '@/components/calendar/ReminderButton';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import LevelLadder from '@/components/signals/LevelLadder';
import TodayTimeline from '@/components/today/TodayTimeline';
import { ArenaHomeCard } from '@/pages/games/arena/ArenaBanner';
import SidePill from '@/components/signals/SidePill';
import { GotIt, Receipt } from '@/components/signals/SignalAck';
import { lastTakeProfitIndex, normalizeSignal } from '@/utils/signals/normalizeSignal';
import { describeUpdate } from '@/utils/signals/describeUpdate';
import {
  beirutMinutesOfDay,
  formatBeirutDateTime,
  formatBeirutDay,
  formatBeirutTime,
  formatCountdown,
  formatRelativeTime,
  isSameBeirutDay,
  startOfBeirutDayIso,
} from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import { actorFirstName } from '@/utils/helpers/actorName';
import { safeAssetUrl } from '@/utils/helpers/url';
import { summaryWithoutTitle } from '@/utils/helpers/format';

const SOON_MS = 15 * 60 * 1000;
const PUBLISHER_ACTOR_TYPES = ['ib', 'signal_provider'];

function greetingKey() {
  const minutes = beirutMinutesOfDay() ?? 720;
  if (minutes < 5 * 60) return 'tk.home.evening';
  if (minutes < 12 * 60) return 'tk.home.morning';
  if (minutes < 18 * 60) return 'tk.home.afternoon';
  return 'tk.home.evening';
}

function useCountdown(target) {
  const [state, setState] = useState({ label: '', remainingMs: null });
  useEffect(() => {
    if (!target) return undefined;
    const end = new Date(target).getTime();
    const tick = () => setState({ label: formatCountdown(target), remainingMs: end - Date.now() });
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [target]);
  return state;
}

function Empty({ loading, emptyKey = 'common.noRecords' }) {
  return <p className="tk-empty">{resolveCopy(loading ? 'common.loading' : emptyKey)}</p>;
}

function Eyebrow({ index, label, children }) {
  return (
    <p className="tk-eyebrow">
      {index ? <span className="tk-eyebrow__index">{index}</span> : null}
      <span>{label}</span>
      {children}
    </p>
  );
}

/** 01 · Changed — the newest publisher update, previous → current value. */
function ChangedCard({ change, signal }) {
  if (!change) return null;
  return (
    <section className="tk-changed" aria-labelledby="tk-changed-title">
      <Eyebrow label={resolveCopy('tk.home.changed')}>
        <span className="tk-tag">{resolveCopy('tk.home.newest')}</span>
        <time dateTime={change.at}>{formatBeirutTime(change.at)}</time>
        <span className="tk-muted">· {formatRelativeTime(change.at)}</span>
      </Eyebrow>
      <h2 id="tk-changed-title" className="tk-changed__title">
        {resolveCopy(change.titleKey)}
        {change.from && change.to ? (
          <span className="tk-changed__move tnum">
            {change.from} <span className="tk-arrow" aria-hidden="true">→</span>
            <span className="sr-only">{resolveCopy('tk.home.to')}</span> {change.to}
          </span>
        ) : null}
        {change.remaining !== null && change.remaining !== undefined && !change.to ? (
          <span className="tk-changed__move">{resolveCopy('tk.home.remaining', { n: change.remaining })}</span>
        ) : null}
      </h2>
      {change.message ? <p className="tk-changed__msg">{change.message}</p> : null}
      <p className="tk-muted tk-small">
        {signal?.instrument} · {resolveCopy('tk.home.reviewFirst')}
      </p>
    </section>
  );
}

/** 02 · In focus — the current signal with publisher levels. */
function InFocus({ signal, updates, receipt, isClient, acking, ackError, onAck, loading, actorType, canPublish }) {
  if (!signal) {
    const isPublisher = PUBLISHER_ACTOR_TYPES.includes(actorType);
    let copyKey = 'main.noSignalAny';
    if (actorType === 'client') copyKey = 'main.noSignal';
    else if (isPublisher) copyKey = 'main.noSignalOwn';
    return (
      <section className="tk-focus">
        <Eyebrow label={resolveCopy('tk.home.inFocus')} />
        {loading ? (
          <div className="tk-skeleton" aria-busy="true" aria-label={resolveCopy('common.loading')}>
            <span className="tk-skel tk-skel--title" />
            <span className="tk-skel tk-skel--grid" />
            <span className="tk-skel tk-skel--line" />
          </div>
        ) : (
          <p className="tk-empty">{resolveCopy(copyKey)}</p>
        )}
        {canPublish && isPublisher ? (
          <Link className="tk-btn tk-btn--primary" to={ROUTES.IB_SIGNALS_DESK}>
            {resolveCopy('main.openSignalsDesk')}
          </Link>
        ) : null}
      </section>
    );
  }

  const slMove = updates.find((u) => u.levelKey === 'signals.level.stopLoss');
  const notes = {};
  if (slMove) notes.sl = { text: resolveCopy('tk.level.moved', { time: formatBeirutTime(slMove.at) }) };
  if (signal.status === 'tp_reached') {
    const hitIndex = lastTakeProfitIndex(signal.takeProfits);
    const slot = hitIndex >= 0 ? hitIndex + 1 : 1;
    notes[`tp${slot}`] = { text: resolveCopy('tk.level.hit'), tone: 'buy' };
  }
  if (signal.status === 'sl_reached') notes.sl = { text: resolveCopy('tk.level.slHit'), tone: 'sell' };

  const partial = signal.remainingPortion !== null && signal.remainingPortion < 100 && signal.isLive;
  return (
    <section className="tk-focus" aria-labelledby="tk-focus-title">
      <Eyebrow label={resolveCopy('tk.home.inFocus')}>
        <span className="tk-muted">
          {resolveCopy('tk.home.latestFrom', { name: signal.publisher || resolveCopy('tk.strip.publisher') })}
          {updates.length ? ` · ${resolveCopy('tk.home.updates', { n: updates.length })}` : ''}
        </span>
      </Eyebrow>
      <div className="tk-focus__head">
        <h2 id="tk-focus-title" className="tk-instrument">{signal.instrument}</h2>
        <SidePill signal={signal} />
        <span className="tk-status">
          {resolveCopy(`signals.status.${signal.status}`)}
          {partial ? ` · ${resolveCopy('signals.remaining', { n: signal.remainingPortion })}` : ''}
        </span>
      </div>
      <LevelLadder signal={signal} notes={notes} />
      <p className="tk-note">
        <span className="tk-note__icon" aria-hidden="true">i</span>
        {resolveCopy('tk.home.publisherLevels')}
        {signal.publishedAt ? ` · ${resolveCopy('tk.home.published', { at: formatBeirutDateTime(signal.publishedAt) })}` : ''}
      </p>
      <div className="tk-focus__actions">
        {isClient ? <GotIt receipt={receipt} acking={acking} onAck={onAck} error={ackError} /> : null}
        <Link className="tk-btn tk-btn--outline" to={ROUTES.SIGNALS}>
          {resolveCopy('tk.home.openHistory')}
        </Link>
      </div>
      <Receipt receipt={receipt} />
      {isClient && !receipt?.viewer_acknowledged ? (
        <GotIt receipt={receipt} acking={acking} onAck={onAck} error={ackError} sticky />
      ) : null}
    </section>
  );
}

/** 03 · Ahead — next high-impact event with live countdown. */
function Ahead({ event, loading }) {
  const startsAt = event?.startsAt || event?.event_at;
  const { label, remainingMs } = useCountdown(startsAt);
  const soon = remainingMs !== null && remainingMs > 0 && remainingMs < SOON_MS;
  return (
    <section className="tk-ahead" aria-labelledby="tk-ahead-title">
      <Eyebrow label={resolveCopy('tk.home.ahead')} />
      {!event ? (
        <Empty loading={loading} emptyKey="tk.home.noEvent" />
      ) : (
        <>
          <h2 id="tk-ahead-title" className="tk-ahead__title">
            {event.title}
            {event.currency ? <span className="tk-muted"> · {event.currency}</span> : null}
          </h2>
          {event.impact ? (
            <p className={clsx('tk-impact', `tk-impact--${String(event.impact).toLowerCase()}`)}>
              {resolveCopy(`calendar.impact.${String(event.impact).toLowerCase()}`)}
            </p>
          ) : null}
          <p className="tk-muted">{formatBeirutDateTime(startsAt)}</p>
          <p className={clsx('tk-countdown tnum', soon && 'tk-countdown--soon')} aria-live="off">{label}</p>
          {event.forecast || event.previous ? (
            <p className="tk-muted tk-small">
              {event.forecast ? resolveCopy('tk.home.forecast', { v: event.forecast }) : ''}
              {event.previous ? ` · ${resolveCopy('tk.home.previous', { v: event.previous })}` : ''}
            </p>
          ) : null}
          <ReminderButton event={{ id: event.id || event.uuid, startsAt }} />
        </>
      )}
    </section>
  );
}

function YourIb({ nickname, canChat }) {
  if (!nickname) return null;
  return (
    <section className="tk-side-block" aria-label={resolveCopy('main.yourIb')}>
      <Eyebrow label={resolveCopy('main.yourIb')} />
      <div className="tk-ib">
        <span className="tk-avatar" aria-hidden="true">{nickname.slice(0, 1).toUpperCase()}</span>
        <p className="tk-ib__name">{nickname}</p>
      </div>
      {canChat ? (
        <Link className="tk-btn tk-btn--outline tk-btn--sm" to={ROUTES.COMMUNITY}>
          {resolveCopy('main.openRoom')}
        </Link>
      ) : null}
    </section>
  );
}

const fromLabel = (item) =>
  item.source === 'ib'
    ? item.authorName
      ? resolveCopy('main.fromIbNamed', { name: item.authorName })
      : resolveCopy('main.fromYourIb')
    : resolveCopy('main.fromOrganization');

/** Full announcement (§02, §04): banner, text, who published it and when. */
function AnnouncementDetail({ item, onClose }) {
  if (!item) return null;
  const bannerSrc = safeAssetUrl(item.bannerUrl);
  return (
    <Modal open title={item.title} onClose={onClose} size="md"
      footer={<Button variant="primary" onClick={onClose}>common.close</Button>}>
      <article className="tk-announce">
        {bannerSrc ? <img className="tk-announce__banner" src={bannerSrc} alt="" loading="lazy" /> : null}
        <p className="tk-announce__meta">
          <span className={clsx('tk-chip', item.source === 'ib' ? 'tk-chip--accent' : 'tk-chip--neutral')}>{fromLabel(item)}</span>
          {item.publishedAt ? <time dateTime={item.publishedAt}>{formatBeirutDateTime(item.publishedAt)}</time> : null}
        </p>
        {item.body ? <p className="tk-announce__body">{item.body}</p> : null}
      </article>
    </Modal>
  );
}

function Notices({ items, onOpen }) {
  if (!items.length) return null;
  return (
    <section className="tk-side-block">
      <Eyebrow label={resolveCopy('main.announcements')} />
      <ul className="tk-rows">
        {items.slice(0, 3).map((item) => (
          <li key={item.id}>
            <button type="button" className="tk-row tk-row--button" onClick={() => onOpen(item)}>
              <time dateTime={item.publishedAt}>{formatRelativeTime(item.publishedAt)}</time>
              <span className="tk-row__main">{item.title}</span>
              <span className={clsx('tk-chip', item.source === 'ib' ? 'tk-chip--accent' : 'tk-chip--neutral')}>
                {fromLabel(item)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MarketHighlight({ featured, loading }) {
  return (
    <section className="tk-highlight">
      <Eyebrow label={resolveCopy('main.marketHighlight')}>
        {featured?.source ? <span className="tk-muted">· {featured.source}</span> : null}
        {featured?.publishedAt ? <span className="tk-muted">· {formatRelativeTime(featured.publishedAt)}</span> : null}
      </Eyebrow>
      {featured ? (
        <>
          <h3 className="tk-highlight__title">{featured.title || featured.headline}</h3>
          {summaryWithoutTitle(featured.title || featured.headline, featured.summary || featured.body) ? (
            <p className="tk-muted">{summaryWithoutTitle(featured.title || featured.headline, featured.summary || featured.body)}</p>
          ) : null}
        </>
      ) : (
        <Empty loading={loading} emptyKey="main.noNews" />
      )}
      <Link className="tk-btn tk-btn--outline tk-btn--sm" to={ROUTES.NEWS}>
        {resolveCopy('main.allNews')}
      </Link>
    </section>
  );
}

function MainPage() {
  const dispatch = useDispatch();
  const { actor, actorType } = useAuth();
  const { hasPermission } = usePermission();
  const { data, loading } = useSelector((state) => state.main);

  const calendarItems = useSelector((state) => state.calendar.items);

  useEffect(() => {
    dispatch(fetchMain());
    dispatch(fetchCalendar({ from: startOfBeirutDayIso(), pageSize: 100, page: 1 }));
    dispatch(fetchReminders());
  }, [dispatch]);

  // Today's US and EU releases that matter (medium/high), as pins on the session strip.
  const railEvents = useMemo(
    () =>
      (calendarItems || []).filter(
        (event) =>
          ['medium', 'high'].includes(event.impact) &&
          ['US', 'EU'].includes(event.countryCode) &&
          isSameBeirutDay(event.startsAt)
      ),
    [calendarItems]
  );

  const latestId = data?.latestSignal?.id || null;
  const detail = useSignalDetail(latestId);
  const signal = useMemo(
    () => normalizeSignal(detail.signal || data?.latestSignal),
    [detail.signal, data?.latestSignal]
  );
  const updates = useMemo(
    () => detail.updates.map((u) => describeUpdate(u, signal?.decimals)).filter(Boolean),
    [detail.updates, signal?.decimals]
  );
  const change = updates[0] || null;
  const updatesToday = updates.filter((u) => isSameBeirutDay(u.at)).length;

  const [openNotice, setOpenNotice] = useState(null);
  const announcements = data?.announcements || [];
  const pinned = announcements.find((item) => item.isPinned) || null;
  const pinnedBanner = pinned ? safeAssetUrl(pinned.bannerUrl) : null;
  const nextEvent = data?.nextEvent || null;
  const nextStart = nextEvent?.startsAt || nextEvent?.event_at;
  const isClient = actorType === 'client';
  const name = actorFirstName(actor) || resolveCopy('main.traderFallback');

  return (
    <div className="page tk-home">
      <header className="tk-home__head">
        <div className="tk-greet">
          <p className="tk-greet__date">
            {formatBeirutDay(new Date())} · {formatBeirutTime(new Date())} {resolveCopy('common.beirut')}
          </p>
          <h1 className="tk-greet__title">
            {(() => {
              const [before, after = ''] = resolveCopy(greetingKey(), { name: '\u0000' }).split('\u0000');
              return (
                <>
                  {before}
                  <span className="au-accent-word">{name}</span>
                  {after}
                </>
              );
            })()}
          </h1>
          <p className="tk-greet__sub">
            {resolveCopy('tk.home.brief')}
            {updatesToday && signal?.publisher
              ? ` · ${resolveCopy('tk.home.updatesToday', { n: updatesToday, name: signal.publisher })}`
              : ''}
            {nextEvent && nextStart ? ` · ${resolveCopy('tk.home.eventIn', { title: nextEvent.title, time: formatBeirutTime(nextStart) })}` : ''}
          </p>
        </div>
        {pinned ? (
          <button type="button" className={clsx('tk-pinned tk-pinned--button', pinnedBanner && 'tk-pinned--banner')}
            onClick={() => setOpenNotice(pinned)}>
            {pinnedBanner ? <img className="tk-pinned__banner" src={pinnedBanner} alt="" loading="lazy" /> : null}
            <span className="tk-pinned__label">{resolveCopy('tk.home.pinned')}</span>
            <span className="tk-pinned__title">{pinned.title}</span>
            <span className="tk-pinned__from">{fromLabel(pinned)}</span>
          </button>
        ) : null}
      </header>

      <SessionRail events={railEvents} className="tk-home__rail" />

      <div className="tk-home__grid">
        <div className="tk-home__main">
          {change ? (
            <div className="tk-panel tk-panel--compact tk-home__changed">
              <ChangedCard change={change} signal={signal} />
            </div>
          ) : null}
          <div className="tk-panel tk-panel--hero tk-home__focus">
            <InFocus
              signal={signal}
              updates={updates}
              receipt={detail.receipt}
              isClient={isClient}
              acking={detail.acking}
              ackError={detail.ackError}
              onAck={detail.acknowledge}
              loading={loading || detail.loading}
              actorType={actorType}
              canPublish={hasPermission(DATA_PERMISSIONS.SIGNAL_CREATE)}
            />
          </div>
          <div className="tk-panel tk-home__today">
            <TodayTimeline
              events={calendarItems || []}
              updates={updates}
              updatesSignal={signal}
              announcements={announcements}
            />
          </div>
        </div>
        <aside className="tk-home__side">
          <div className="tk-panel tk-panel--compact tk-home__ahead">
            <Ahead event={nextEvent} loading={loading} />
          </div>
          {actorType === 'client' || actorType === 'ib' ? <ArenaHomeCard audience={actorType === 'client' ? 'client' : 'ib'} /> : null}
          <div className="tk-panel tk-panel--compact">
            <MarketHighlight featured={data?.featuredNews || null} loading={loading} />
          </div>
          {isClient && data?.ib?.nickname ? (
            <div className="tk-panel tk-panel--compact">
              <YourIb nickname={data?.ib?.nickname} canChat={CHAT_ACTOR_TYPES.includes(actorType)} />
            </div>
          ) : null}
          {announcements.some((item) => item !== pinned) ? (
            <div className="tk-panel tk-panel--compact">
              <Notices items={announcements.filter((item) => item !== pinned)} onOpen={setOpenNotice} />
            </div>
          ) : null}
        </aside>
      </div>
      <AnnouncementDetail item={openNotice} onClose={() => setOpenNotice(null)} />
    </div>
  );
}

export default MainPage;
