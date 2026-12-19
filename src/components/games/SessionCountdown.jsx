import { useEffect, useRef, useState } from 'react';
import { resolveCopy } from '@/utils/helpers/copy';

/**
 * Anchors on server remainingMs + performance.now().
 * Does not use Date.now() / expiresAt for the deadline.
 */
function SessionCountdown({ remainingMs, onReachZero }) {
  const anchorRef = useRef({ remaining: 0, perf: 0 });
  const firedRef = useRef(false);
  const [displayMs, setDisplayMs] = useState(0);

  useEffect(() => {
    const value = Number(remainingMs);
    anchorRef.current = {
      remaining: Number.isFinite(value) ? Math.max(0, value) : 0,
      perf: performance.now(),
    };
    firedRef.current = false;
    setDisplayMs(anchorRef.current.remaining);
  }, [remainingMs]);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const { remaining, perf } = anchorRef.current;
      const next = Math.max(0, remaining - (performance.now() - perf));
      setDisplayMs(next);
      if (next <= 0) {
        if (!firedRef.current) {
          firedRef.current = true;
          onReachZero?.();
        }
        return;
      }
      frame = window.setTimeout(tick, 100);
    };
    frame = window.setTimeout(tick, 100);
    return () => window.clearTimeout(frame);
  }, [remainingMs, onReachZero]);

  const totalSec = Math.ceil(displayMs / 1000);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  const urgent = displayMs <= 5000;

  return (
    <div className={`session-countdown${urgent ? ' is-urgent' : ''}`}>
      <span className="tiny muted">{resolveCopy('games.countdown')}</span>
      <strong className="mono">{mm}:{ss}</strong>
    </div>
  );
}

export default SessionCountdown;
