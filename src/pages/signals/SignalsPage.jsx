import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import { fetchSignals } from '@/store/features/signals/signalsSlice';
import { useAuth } from '@/hooks/useAuth';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import SidePill from '@/components/signals/SidePill';
import SignalDetail from '@/components/signals/SignalDetail';
import ProvidersPanel from '@/components/signals/ProvidersPanel';
import EmptyState from '@/components/common/EmptyState';
import { normalizeSignal } from '@/utils/signals/normalizeSignal';
import { formatBeirutDay, formatBeirutTime, isSameBeirutDay } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import SkeletonList from '@/components/common/SkeletonList';

const FILTERS = ['live', 'closed', 'all'];
const FEEDS = ['all', 'ib', 'following'];
const SELECTED_KEY = 'signal';

function readSelected() {
  return new URLSearchParams(window.location.search).get(SELECTED_KEY);
}

function writeSelected(id) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set(SELECTED_KEY, id);
  else url.searchParams.delete(SELECTED_KEY);
  window.history.replaceState(window.history.state, '', url);
}

function SignalRow({ signal, selected, onSelect }) {
  const partial = signal.remainingPortion !== null && signal.remainingPortion < 100 && signal.isLive;
  const when = signal.updatedAt || signal.publishedAt;
  return (
    <li>
      <button
        type="button"
        className={clsx('tk-sigrow', selected && 'tk-sigrow--selected', !signal.isLive && 'tk-sigrow--settled')}
        aria-current={selected ? 'true' : undefined}
        onClick={() => onSelect(signal.id)}
      >
        <time dateTime={when}>{isSameBeirutDay(when) ? formatBeirutTime(when) : formatBeirutDay(when)}</time>
        <span className="tk-sigrow__main">
          <strong>{signal.instrument}</strong>
          <SidePill signal={signal} />
        </span>
        <span className={clsx('tk-chip', signal.isLive ? 'tk-chip--accent' : 'tk-chip--neutral')}>
          {resolveCopy(`signals.status.${signal.status}`)}
          {partial ? ` · ${signal.remainingPortion} %` : ''}
        </span>
      </button>
    </li>
  );
}

function SignalsPage() {
  const dispatch = useDispatch();
  const { actorType } = useAuth();
  const { items: rawItems, loading, error } = useSelector((state) => state.signals);
  const [filter, setFilter] = useState('live');
  const [feed, setFeed] = useState('all');
  const [selectedId, setSelectedId] = useState(readSelected);
  const [showProviders, setShowProviders] = useState(false);
  const isPhone = useMediaQuery('(max-width: 720px)');
  const canFollow = actorType === 'client' || actorType === 'ib';

  useEffect(() => {
    const params = feed === 'all' ? {} : { feed };
    dispatch(fetchSignals(params));
  }, [dispatch, feed]);

  const signals = useMemo(() => (rawItems || []).map(normalizeSignal).filter(Boolean), [rawItems]);
  const groups = useMemo(
    () => ({ live: signals.filter((s) => s.isLive), closed: signals.filter((s) => !s.isLive), all: signals }),
    [signals]
  );
  const shown = groups[filter];

  // Desktop always has a selection; phones show the list until a signal is opened.
  const effectiveId = selectedId || (!isPhone ? (groups.live[0] || signals[0])?.id : null);

  const select = (id) => {
    setSelectedId(id);
    writeSelected(id);
  };

  return (
    <div className="page tk-signals">
      <header className="tk-signals__head">
        <div>
          <h1 className="tk-greet__title">{resolveCopy('tk.signals.title')}</h1>
          <p className="tk-muted">{resolveCopy('tk.signals.subtitle')}</p>
        </div>
        {canFollow ? (
          <button
            type="button"
            className={clsx('tk-btn tk-btn--outline tk-btn--sm', showProviders && 'tk-btn--active')}
            aria-pressed={showProviders}
            onClick={() => setShowProviders((v) => !v)}
          >
            {resolveCopy(showProviders ? 'signals.providers.hide' : 'signals.providers.show')}
          </button>
        ) : null}
      </header>

      {error ? <p className="inline-alert inline-alert--danger">{error}</p> : null}

      {canFollow && showProviders ? <ProvidersPanel /> : null}

      {!signals.length && !loading ? (
        <div className="tk-panel">
          <EmptyState title="signals.empty" description="signals.emptyBody" />
        </div>
      ) : !signals.length && loading ? (
        <SkeletonList rows={6} className="tk-panel" />
      ) : (
        <div className={clsx('tk-signals__grid', isPhone && effectiveId && 'tk-signals__grid--detail')}>
          <section className="tk-panel tk-signals__list" aria-label={resolveCopy('tk.signals.title')}>
            {canFollow ? (
              <div className="tk-seg" role="group" aria-label={resolveCopy('signals.feed.label')}>
                {FEEDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={feed === id}
                    className={clsx('tk-seg__item', feed === id && 'tk-seg__item--active')}
                    onClick={() => {
                      setFeed(id);
                      setSelectedId(null);
                      writeSelected(null);
                    }}
                  >
                    {resolveCopy(`signals.feed.${id}`)}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="tk-seg" role="group" aria-label={resolveCopy('tk.signals.filter')}>
              {FILTERS.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filter === id}
                  className={clsx('tk-seg__item', filter === id && 'tk-seg__item--active')}
                  onClick={() => setFilter(id)}
                >
                  {resolveCopy(`signals.filter.${id}`)}
                  <span className="tk-seg__count tnum">{groups[id].length}</span>
                </button>
              ))}
            </div>
            {shown.length ? (
              <ul className="tk-siglist">
                {shown.map((signal) => (
                  <SignalRow key={signal.id} signal={signal} selected={signal.id === effectiveId} onSelect={select} />
                ))}
              </ul>
            ) : (
              <p className="tk-empty">{resolveCopy(`tk.signals.none.${filter}`)}</p>
            )}
          </section>

          {effectiveId ? (
            <SignalDetail
              key={effectiveId}
              signalId={effectiveId}
              canAcknowledge={actorType === 'client'}
              onBack={isPhone ? () => select(null) : undefined}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

export default SignalsPage;
