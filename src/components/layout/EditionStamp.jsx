import clsx from 'clsx';
import { useBeirutClock } from '@/hooks/useBeirutClock';
import { currentEdition } from '@/utils/helpers/edition';
import { formatBeirutDay, formatBeirutTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

/** "Afternoon edition · Mon 7 Dec · 20:28 Beirut", the masthead dateline. */
function EditionStamp({ className }) {
  const now = useBeirutClock();
  const { current, next } = currentEdition(now);

  return (
    <p className={clsx('edition-stamp', className)}>
      <span className="edition-stamp__name">{resolveCopy(`edition.${current.id}`)}</span>
      <span className="edition-stamp__day">{formatBeirutDay(now)}</span>
      <time className="edition-stamp__time" dateTime={now.toISOString()}>
        {formatBeirutTime(now)} <abbr title="Asia/Beirut">{resolveCopy('session.zone')}</abbr>
      </time>
      <span className="edition-stamp__next">{resolveCopy('edition.next', { time: next.label })}</span>
    </p>
  );
}

export default EditionStamp;
