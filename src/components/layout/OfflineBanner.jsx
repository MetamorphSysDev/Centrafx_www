import { useEffect, useState } from 'react';
import { resolveCopy } from '@/utils/helpers/copy';

/** Phone-visible notice when the connection drops. Data on screen stays; nothing is resent automatically. */
function OfflineBanner() {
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
  if (online) return null;
  return (
    <p className="tk-offline" role="status">
      <span className="tk-offline__dot" aria-hidden="true" />
      {resolveCopy('tk.state.offline')}
    </p>
  );
}

export default OfflineBanner;
