import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import clsx from 'clsx';
import { formatBeirutTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function beirutOffsetLabel() {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Beirut', timeZoneName: 'shortOffset' })
      .formatToParts(new Date())
      .find((p) => p.type === 'timeZoneName');
    return part ? part.value.replace('GMT', 'UTC') : '';
  } catch {
    return '';
  }
}

function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

/** Desktop-only footer: connection, last sync, "events only" and the time-zone note. */
function StatusBar() {
  const online = useOnline();
  const { loading } = useSelector((state) => state.main);
  const [syncedAt, setSyncedAt] = useState(() => new Date());

  useEffect(() => {
    if (!loading) setSyncedAt(new Date());
  }, [loading]);

  return (
    <footer className="status-bar" aria-label={resolveCopy('tk.status.label')}>
      <span className={clsx('status-bar__conn', !online && 'status-bar__conn--off')}>
        <span className="status-bar__dot" aria-hidden="true" />
        {resolveCopy(online ? 'tk.status.connected' : 'tk.status.offline')}
        {online ? <time dateTime={syncedAt.toISOString()}>{formatBeirutTime(syncedAt)}</time> : null}
      </span>
      <span>{resolveCopy('tk.status.eventsOnly')}</span>
      <span>{resolveCopy('tk.status.timezone', { offset: beirutOffsetLabel() })}</span>
    </footer>
  );
}

export default StatusBar;
