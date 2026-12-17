import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { resolveCopy } from '@/utils/helpers/copy';
import { getLocale } from '@/i18n/locale';
import { initialsOf, personHue } from './personColor';

const GROUP_MS = 5 * 60 * 1000;
const NEAR_BOTTOM_PX = 140;

function dayKey(value) {
  const d = new Date(value);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(value) {
  const d = new Date(value);
  const today = new Date();
  const yesterday = new Date(Date.now() - 864e5);
  if (dayKey(d) === dayKey(today)) return resolveCopy('chat.today');
  if (dayKey(d) === dayKey(yesterday)) return resolveCopy('chat.yesterday');
  return new Intl.DateTimeFormat(getLocale() === 'ar' ? 'ar-LB' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
}

function timeOf(value) {
  return new Intl.DateTimeFormat(getLocale() === 'ar' ? 'ar-LB' : 'en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

/**
 * The message list for a busy room. Messages are grouped by day and by author (a run of messages from one
 * person within five minutes shows the name once). It opens at the newest message, keeps your place while
 * older pages load in at the top, and when you have scrolled up it counts new messages instead of jumping.
 */
function ChatStream({ roomId, messages, hasMore, loadingOlder, onLoadOlder, renderBody, roleLabel }) {
  const scrollRef = useRef(null);
  const topRef = useRef(null);
  const anchor = useRef(null);
  const lastCount = useRef(0);
  const lastNewestId = useRef(null);
  const [unseen, setUnseen] = useState(0);
  const [atBottom, setAtBottom] = useState(true);

  const nearBottom = () => {
    const el = scrollRef.current;
    return !el || el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
  };
  const toBottom = (smooth) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    setUnseen(0);
  };

  // a new room opens at its newest message
  useLayoutEffect(() => {
    lastCount.current = 0;
    lastNewestId.current = null;
    setUnseen(0);
  }, [roomId]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const newest = messages[messages.length - 1]?.id ?? null;
    if (anchor.current != null) {
      // older page arrived above: keep the same message under the reader's eye
      el.scrollTop = el.scrollHeight - anchor.current;
      anchor.current = null;
    } else if (!lastCount.current) {
      el.scrollTop = el.scrollHeight;
    } else if (newest !== lastNewestId.current) {
      const mine = messages[messages.length - 1]?.me;
      if (mine || atBottom) el.scrollTop = el.scrollHeight;
      else setUnseen((n) => n + Math.max(1, messages.length - lastCount.current));
    }
    lastCount.current = messages.length;
    lastNewestId.current = newest;
  }, [messages]); // eslint-disable-line react-hooks/exhaustive-deps

  // reaching the top loads the page before it
  useEffect(() => {
    const el = topRef.current;
    if (!el || !hasMore) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) requestOlder();
      },
      { root: scrollRef.current, rootMargin: '200px 0px 0px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadingOlder, onLoadOlder]); // eslint-disable-line react-hooks/exhaustive-deps

  // a failed or empty page must not leave a stale anchor behind
  useEffect(() => {
    if (!loadingOlder) anchor.current = null;
  }, [loadingOlder]);

  const requestOlder = () => {
    const el = scrollRef.current;
    if (!el || !hasMore || loadingOlder || anchor.current != null) return;
    anchor.current = el.scrollHeight - el.scrollTop;
    onLoadOlder?.();
  };

  const onScroll = () => {
    // backup for the observer: some embedded views throttle IntersectionObserver
    if (scrollRef.current && scrollRef.current.scrollTop < 120) requestOlder();
    const bottom = nearBottom();
    setAtBottom(bottom);
    if (bottom && unseen) setUnseen(0);
  };

  let prev = null;
  return (
    <div className="chat-stream">
      <div className="chat-stream__scroll" ref={scrollRef} onScroll={onScroll} role="log" aria-live="polite" aria-relevant="additions">
        <div ref={topRef} className="chat-stream__top">
          {hasMore ? (
            <span className="chat-stream__loading">{loadingOlder ? resolveCopy('chat.loadingOlder') : ' '}</span>
          ) : messages.length ? (
            <span className="chat-stream__start">{resolveCopy('chat.start')}</span>
          ) : null}
        </div>
        {messages.map((msg) => {
          const newDay = !prev || dayKey(prev.createdAt) !== dayKey(msg.createdAt);
          const system = Boolean(msg.systemText);
          const continued =
            !system
            && !prev?.systemText
            && !newDay
            && prev
            && prev.senderId === msg.senderId
            && new Date(msg.createdAt) - new Date(prev.createdAt) < GROUP_MS;
          prev = msg;
          const hue = personHue(msg.senderId);
          const host = msg.roleTag && msg.roleTag !== 'client';
          return (
            <Fragment key={msg.id}>
              {newDay ? (
                <div className="chat-day" role="separator">
                  <span>{dayLabel(msg.createdAt)}</span>
                </div>
              ) : null}
              {system ? (
                <p className="chat-system" role="status">{msg.systemText}</p>
              ) : (
              <article
                className={clsx('chat-msg', msg.me && 'chat-msg--me', continued && 'chat-msg--cont', host && 'chat-msg--host')}
                style={{ '--hue': hue }}
              >
                {!msg.me ? (
                  <span className="chat-msg__avatar" aria-hidden="true">{continued ? '' : initialsOf(msg.authorName)}</span>
                ) : null}
                <div className="chat-msg__col">
                  {!continued ? (
                    <header className="chat-msg__head">
                      <span className="chat-msg__name" dir="auto">{msg.me ? resolveCopy('chat.you') : msg.authorName}</span>
                      {host ? <span className="chat-msg__role">{roleLabel(msg.roleTag)}</span> : null}
                      <time className="chat-msg__time" dateTime={msg.createdAt}>{timeOf(msg.createdAt)}</time>
                    </header>
                  ) : null}
                  <div className="chat-msg__bubble" dir="auto" title={continued ? timeOf(msg.createdAt) : undefined}>
                    {renderBody(msg)}
                  </div>
                </div>
              </article>
              )}
            </Fragment>
          );
        })}
      </div>
      {unseen > 0 || !atBottom ? (
        <button type="button" className="chat-stream__jump" onClick={() => toBottom(true)}>
          {unseen > 0 ? resolveCopy('chat.newMessages', { n: unseen }) : resolveCopy('chat.latest')}
          <span aria-hidden="true">↓</span>
        </button>
      ) : null}
    </div>
  );
}

export default ChatStream;
