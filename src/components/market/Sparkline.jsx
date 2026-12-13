/** A tiny line of recent prices. Decorative: the number beside it carries the meaning. */
function Sparkline({ points = [], width = 56, height = 18, className }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = width / (points.length - 1);
  const d = points
    .map((p, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)},${(height - ((p - min) / span) * (height - 2) - 1).toFixed(1)}`)
    .join(' ');
  return (
    <svg className={className} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export default Sparkline;
