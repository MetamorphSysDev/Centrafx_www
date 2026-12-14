import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { useQuotes } from '@/hooks/useQuotes';
import Sparkline from '@/components/market/Sparkline';
import { formatSignalPrice } from '@/utils/signals/normalizeSignal';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

const shortName = (code) => {
  const key = `instrument.short.${code}`;
  const label = resolveCopy(key);
  return label === key ? code : label;
};

function TickerItem({ quote, previous, hidden }) {
  const dir = quote.change > 0 ? 'up' : quote.change < 0 ? 'down' : 'flat';
  const tick = previous == null || previous === quote.last ? null : quote.last > previous ? 'tick-up' : 'tick-down';
  const pct = `${quote.changePct > 0 ? '+' : ''}${quote.changePct.toFixed(2)}%`;
  return (
    <Link
      to={`${ROUTES.MARKETS}/${quote.symbol}`}
      className={clsx('ticker__item', `ticker__item--${dir}`)}
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      aria-label={hidden ? undefined : `${shortName(quote.symbol)} ${formatSignalPrice(quote.last, quote.decimals)}, ${pct}`}
    >
      <span className="ticker__name">{shortName(quote.symbol)}</span>
      <span key={`${quote.last}-${tick}`} className={clsx('ticker__price', tick)} dir="ltr">
        {formatSignalPrice(quote.last, quote.decimals)}
      </span>
      <span className="ticker__change" dir="ltr">
        <span aria-hidden="true">{dir === 'up' ? '▲' : dir === 'down' ? '▼' : '•'}</span>
        {pct}
      </span>
      <Sparkline className="ticker__spark" points={quote.spark} />
    </Link>
  );
}

/**
 * The live prices strip (SSE quotes stream). Scrolls on its own when it is wider than its space,
 * stops on hover or focus, and stands still for people who prefer reduced motion.
 * Says "Sample data" while the API serves seed prices.
 */
function QuoteTicker({ variant = 'header' }) {
  const { quotes, previous, source } = useQuotes();
  if (!quotes.length) return null;
  const sample = source === 'seed';
  return (
    <div className={clsx('ticker', `ticker--${variant}`)} role="region" aria-label={resolveCopy('ticker.label')}>
      {sample ? (
        <span className="ticker__badge" title={resolveCopy('ticker.sampleHint')}>
          {resolveCopy('ticker.sample')}
        </span>
      ) : (
        <span className="ticker__live" aria-hidden="true" />
      )}
      <div className="ticker__viewport">
        <div className="ticker__track">
          {quotes.map((q) => (
            <TickerItem key={q.symbol} quote={q} previous={previous[q.symbol]} />
          ))}
          {/* second copy makes the loop seamless; hidden from assistive tech and the tab order */}
          {quotes.map((q) => (
            <TickerItem key={`${q.symbol}-loop`} quote={q} previous={previous[q.symbol]} hidden />
          ))}
        </div>
      </div>
    </div>
  );
}

export default QuoteTicker;
