import { useEffect, useState } from 'react';

/** Current instant, refreshed on an interval. Format it with the Beirut helpers in utils/helpers/date. */
export function useBeirutClock(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
