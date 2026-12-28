import { memo, useRef } from 'react';
import { formatPrice } from '../utils/format.js';
import './FlatBox.css';

/**
 * One flat in the floor grid. A real <button> (keyboard accessible).
 * Colour comes from `flat.status`. Tilts in 3D towards the pointer;
 * the tilt is written straight to CSS variables, so it never re-renders React.
 */
function FlatBox({ flat, selected = false, dimmed = false, onOpen }) {
  const ref = useRef(null);
  const frame = useRef(0);

  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const px = (clientX - r.left) / r.width - 0.5;
      const py = (clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--tilt-x', `${(-py * 14).toFixed(2)}deg`);
      el.style.setProperty('--tilt-y', `${(px * 16).toFixed(2)}deg`);
      el.style.setProperty('--glare-x', `${((px + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-y', `${((py + 0.5) * 100).toFixed(1)}%`);
    });
  };

  const onPointerLeave = () => {
    cancelAnimationFrame(frame.current);
    const el = ref.current;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
  };

  return (
    <button
      ref={ref}
      type="button"
      className={`flat-box flat-box--${flat.status}${selected ? ' is-selected' : ''}${dimmed ? ' is-dim' : ''}`}
      onClick={() => onOpen(flat)}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      aria-label={`${flat.flat_no}, ${flat.type}, ${flat.status}, ${formatPrice(flat.price)}. Open details`}
    >
      <span className="flat-box__body">
        <span className="flat-box__glare" aria-hidden="true" />
        <span className="flat-box__top">
          <span className="flat-box__no">{flat.flat_no}</span>
          <span className="flat-box__dot" aria-hidden="true" />
        </span>
        <span className="flat-box__type">{flat.type}</span>
        <span className="flat-box__price">{formatPrice(flat.price)}</span>
      </span>
    </button>
  );
}

export default memo(FlatBox);
