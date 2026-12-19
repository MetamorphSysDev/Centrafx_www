import { useEffect, useRef, useState } from 'react';
import { resolveCopy } from '@/utils/helpers/copy';
import { clampLevel, formatPrice, tickFor } from '@/utils/helpers/tradeMath';

const MIN_HIT_PX = 44;
const LINE_ORDER = ['stopLoss', 'takeProfit', 'entry'];
const LABEL_KEYS = {
  entry: 'games.sniper.entry',
  stopLoss: 'games.sniper.sl',
  takeProfit: 'games.sniper.tp',
};

function svgPointY(svg, clientX, clientY) {
  const ctm = svg?.getScreenCTM();
  if (!ctm) return null;
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  return pt.matrixTransform(ctm.inverse()).y;
}

/**
 * Entry / SL / TP lines rendered inside CandleChart. Drag with Pointer Events (mouse, touch, pen)
 * or focus a line and use the arrow keys. Values snap to the price tick and stay inside the
 * public limits and level order. Read-only when `onChange` is absent.
 */
function TradeLinesLayer({
  scale,
  side,
  levels,
  currentPrice,
  limits,
  precision,
  onChange = null,
  onDragStateChange = null,
  disabled = false,
  zone = null,
}) {
  const groupRef = useRef(null);
  const dragRef = useRef(null);
  const [hitHeight, setHitHeight] = useState(MIN_HIT_PX);
  const [active, setActive] = useState(null);
  const editable = Boolean(onChange) && !disabled;

  useEffect(() => {
    const measure = () => {
      const ctm = groupRef.current?.ownerSVGElement?.getScreenCTM();
      const pxPerUnit = ctm ? Math.abs(ctm.d) : 1;
      if (pxPerUnit > 0) setHitHeight(MIN_HIT_PX / pxPerUnit);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  if (!scale) return null;
  const hasLevels = levels && ['entry', 'stopLoss', 'takeProfit'].every((f) => Number.isFinite(levels[f]));
  const width = scale.width;

  const move = (field, price) => {
    const next = clampLevel({ field, price, side, levels, currentPrice, limits, precision });
    if (next !== levels[field]) onChange(field, next);
  };

  const handlers = (field) => {
    if (!editable) return {};
    return {
      tabIndex: 0,
      role: 'slider',
      'aria-label': resolveCopy(LABEL_KEYS[field]),
      'aria-valuenow': levels[field],
      onPointerDown: (event) => {
        event.preventDefault();
        try {
          event.currentTarget.setPointerCapture?.(event.pointerId);
        } catch (_err) {
          // capture is best-effort; moves still reach this group while the pointer is over it
        }
        // Hit areas overlap when lines are close: grab the line nearest the finger.
        const y = svgPointY(event.currentTarget.ownerSVGElement, event.clientX, event.clientY);
        const target = y == null
          ? field
          : LINE_ORDER.reduce((best, f) => (
            Math.abs(scale.y(levels[f]) - y) < Math.abs(scale.y(levels[best]) - y) ? f : best
          ), field);
        dragRef.current = target;
        setActive(target);
        onDragStateChange?.(true);
      },
      onPointerMove: (event) => {
        const target = dragRef.current;
        if (!target) return;
        const y = svgPointY(event.currentTarget.ownerSVGElement, event.clientX, event.clientY);
        if (y != null) move(target, scale.yToPrice(y));
      },
      onPointerUp: (event) => {
        try {
          event.currentTarget.releasePointerCapture?.(event.pointerId);
        } catch (_err) {
          // not captured
        }
        dragRef.current = null;
        setActive(null);
        onDragStateChange?.(false);
      },
      onPointerCancel: () => {
        dragRef.current = null;
        setActive(null);
        onDragStateChange?.(false);
      },
      onFocus: () => setActive(field),
      onBlur: () => setActive((cur) => (cur === field ? null : cur)),
      onKeyDown: (event) => {
        const tick = tickFor(precision);
        const steps = event.shiftKey ? 10 : 1;
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          move(field, levels[field] + tick * steps);
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          move(field, levels[field] - tick * steps);
        }
      },
    };
  };

  const band = (from, to, className, minHeight = 0) => {
    const y1 = scale.y(from);
    const y2 = scale.y(to);
    const height = Math.max(minHeight, Math.abs(y2 - y1));
    const mid = (y1 + y2) / 2;
    return (
      <rect
        className={className}
        x="0"
        y={mid - height / 2}
        width={width}
        height={height}
      />
    );
  };

  return (
    <g ref={groupRef} className={`trade-lines${editable ? ' is-editable' : ''}`}>
      {zone ? band(zone.low, zone.high, 'trade-lines__zone', 4) : null}
      {hasLevels ? (
        <>
          {band(levels.entry, levels.takeProfit, 'trade-lines__band trade-lines__band--reward')}
          {band(levels.entry, levels.stopLoss, 'trade-lines__band trade-lines__band--risk')}
          {LINE_ORDER.map((field) => {
            const y = scale.y(levels[field]);
            return (
              <g
                key={field}
                className={`trade-line trade-line--${field}${active === field ? ' is-active' : ''}`}
                {...handlers(field)}
              >
                <line x1="0" y1={y} x2={width} y2={y} />
                <rect className="trade-line__label-bg" x={width - 74} y={y - 7} width="72" height="12" rx="2" />
                <text x={width - 4} y={y + 2.5} textAnchor="end">
                  {resolveCopy(LABEL_KEYS[field])} {formatPrice(levels[field], precision)}
                </text>
                {editable ? (
                  <rect className="trade-line__hit" x="0" y={y - hitHeight / 2} width={width} height={hitHeight} />
                ) : null}
              </g>
            );
          })}
        </>
      ) : null}
    </g>
  );
}

export default TradeLinesLayer;
