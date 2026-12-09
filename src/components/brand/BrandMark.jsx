import clsx from 'clsx';

/** "Candle huddle" mark: a circle of candles around a leading one; the top tick uses the signal colour. */
export function BrandGlyph({ size = 20, className }) {
  return (
    <svg className={clsx('brand-glyph', className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g fill="currentColor">
        <path d="M25 17h14v28H25z" />
        <path d="M30 45h4v11h-4z" />
        <path d="M6 27h14v20H6z" />
        <path d="M11 47h4v9h-4z" />
        <path d="M9 16h8v8H9z" />
        <path d="M44 27h14v20H44z" />
        <path d="M49 47h4v9h-4z" />
        <path d="M47 16h8v8h-8z" />
      </g>
      <path className="brand-glyph__tick" d="M28 6h8v8h-8z" />
    </svg>
  );
}

/** Logo mark + "tikker.trade" wordmark with the signal-coloured dot. */
function BrandMark({ className, compact = false }) {
  return (
    <span className={clsx('brand-mark', className)} aria-label="tikker.trade">
      <BrandGlyph />
      {compact ? null : (
        <span className="brand-mark__word" aria-hidden="true">
          tikker<span className="brand-mark__dot">.</span>trade
        </span>
      )}
    </span>
  );
}

export default BrandMark;
