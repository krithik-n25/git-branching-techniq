import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import './Tower3D.css';

/*
  A real 3D tower made with CSS 3D transforms (no libraries).
  - Built entirely from the `flats` data: floors are grouped from `floor`,
    flat widths come from `type`, colours from `status`.
  - Drag (mouse / touch) or arrow keys to rotate, +/- to zoom.
  - Rotation runs in requestAnimationFrame and writes the transform straight
    to the DOM, so dragging never re-renders React -> no lag.
*/

const UNIT_W = { '3BHK': 118, '2BHK': 88 };
const GAP = 8;
const SLAB = 10;
const BASE_WIDTH = 720; // width the scene needs at scale 1
const DEFAULT_VIEW = { rx: -16, ry: -32, zoom: 1 };
const ZOOM_MIN = 0.6;
const ZOOM_MAX = 1.6;
const AUTO_SPEED = 0.006; // deg per ms (≈ 6°/s turntable)
const IDLE_BEFORE_AUTO = 5000;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function buildLayout(flats) {
  const byFloor = new Map();
  flats.forEach((flat) => {
    if (!byFloor.has(flat.floor)) byFloor.set(flat.floor, []);
    byFloor.get(flat.floor).push(flat);
  });

  const floorNos = [...byFloor.keys()].sort((a, b) => a - b); // bottom -> top
  const floors = floorNos.map((floor, index) => {
    const row = byFloor.get(floor).slice().sort((a, b) => a.flat_no.localeCompare(b.flat_no));
    const widths = row.map((f) => UNIT_W[f.type] ?? 110);
    const rowW = widths.reduce((sum, w) => sum + w, 0) + GAP * (row.length - 1);
    let cursor = -rowW / 2;
    const units = row.map((flat, k) => {
      const w = widths[k];
      const x = cursor + w / 2;
      cursor += w + GAP;
      return { flat, x, w };
    });
    return { floor, index, rowW, units };
  });

  const maxRowW = floors.reduce((m, f) => Math.max(m, f.rowW), 0);
  return { floors, maxRowW };
}

/** Six faces of a cuboid. Size comes from CSS vars --w --h --d on the parent. */
function Faces({ front }) {
  return (
    <>
      <span className="t3-face t3-face--front">{front}</span>
      <span className="t3-face t3-face--back" />
      <span className="t3-face t3-face--right" />
      <span className="t3-face t3-face--left" />
      <span className="t3-face t3-face--top" />
      <span className="t3-face t3-face--bottom" />
    </>
  );
}

const Flat3D = memo(function Flat3D({ unit, selected, dimmed, onActivate }) {
  const { flat, x, w } = unit;
  return (
    <button
      type="button"
      className={`t3-box t3-flat t3-flat--${flat.status}${selected ? ' is-selected' : ''}${dimmed ? ' is-dim' : ''}`}
      style={{ '--w': `${w}px`, '--x': `${x}px` }}
      onClick={() => onActivate(flat)}
      aria-pressed={selected}
      aria-label={`${flat.flat_no}, ${flat.type}, floor ${flat.floor}, ${flat.status}${selected ? '. Press again to open' : ''}`}
    >
      <Faces
        front={
          <>
            <span className="t3-window" aria-hidden="true" />
            <span className="t3-balcony" aria-hidden="true" />
            <span className="t3-label">
              {flat.flat_no}
              <span className="t3-label__type">{flat.type}</span>
            </span>
          </>
        }
      />
    </button>
  );
});

function Tower3D({
  flats,
  selectedId,
  filter = 'all',
  focusFloor = null,
  exploded = false,
  onActivate,
  onFocusFloor,
  onToggleExplode,
}) {
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const view = useRef({
    rx: DEFAULT_VIEW.rx,
    ry: DEFAULT_VIEW.ry,
    zoom: DEFAULT_VIEW.zoom,
    tRx: null,
    tRy: null,
    tZoom: DEFAULT_VIEW.zoom,
    vx: 0,
    vy: 0,
    fit: 1,
    hovering: false,
    lastInteract: -Infinity,
    visible: true,
    reduced: false,
    lastCss: '',
  });
  const drag = useRef({ active: false, moved: false, captured: false, id: null, x: 0, y: 0, t: 0 });

  const { floors, maxRowW } = useMemo(() => buildLayout(flats), [flats]);
  const center = (floors.length - 1) / 2;

  /* ---------------- animation loop ---------------- */
  useEffect(() => {
    const v = view.current;
    v.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();

    const tick = (now) => {
      const dt = Math.min(48, now - last);
      last = now;

      if (v.visible) {
        if (!drag.current.active) {
          // inertia after a drag
          if (Math.abs(v.vy) > 0.0005 || Math.abs(v.vx) > 0.0005) {
            v.ry += v.vy * dt;
            v.rx += v.vx * dt;
            const decay = Math.pow(0.992, dt);
            v.vy *= decay;
            v.vx *= decay;
          }
          // eased moves from buttons / keys
          if (v.tRy !== null) {
            v.ry += (v.tRy - v.ry) * Math.min(1, dt * 0.009);
            if (Math.abs(v.tRy - v.ry) < 0.05) v.tRy = null;
          }
          if (v.tRx !== null) {
            v.rx += (v.tRx - v.rx) * Math.min(1, dt * 0.009);
            if (Math.abs(v.tRx - v.rx) < 0.05) v.tRx = null;
          }
          // slow showroom turntable when idle
          if (!v.reduced && !v.hovering && now - v.lastInteract > IDLE_BEFORE_AUTO) {
            v.ry += AUTO_SPEED * dt;
          }
        }
        v.zoom += (v.tZoom - v.zoom) * Math.min(1, dt * 0.012);
        v.rx = clamp(v.rx, -42, 6);

        const scale = v.fit * v.zoom;
        const css = `rotateX(${v.rx.toFixed(2)}deg) rotateY(${v.ry.toFixed(2)}deg) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, ${scale.toFixed(4)})`;
        if (css !== v.lastCss && sceneRef.current) {
          sceneRef.current.style.transform = css;
          v.lastCss = css;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* ---------------- fit to container + pause when offscreen ---------------- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const v = view.current;

    const ro = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      v.fit = clamp(width / BASE_WIDTH, 0.42, 1.05);
    });
    ro.observe(stage);

    const io = new IntersectionObserver(([entry]) => {
      v.visible = entry.isIntersecting;
    });
    io.observe(stage);

    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  /* ---------------- pointer: drag to rotate ---------------- */
  const markInteract = () => {
    view.current.lastInteract = performance.now();
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const d = drag.current;
    d.active = true;
    d.moved = false;
    d.captured = false;
    d.id = e.pointerId;
    d.x = e.clientX;
    d.y = e.clientY;
    d.t = performance.now();
    const v = view.current;
    v.vx = 0;
    v.vy = 0;
    v.tRx = null;
    v.tRy = null;
    markInteract();
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d.active || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;

    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    if (!d.moved) {
      d.moved = true;
      // capture only once it's a real drag, so plain clicks still reach the flats
      try {
        stageRef.current.setPointerCapture(e.pointerId);
        d.captured = true;
      } catch {
        /* ignore */
      }
    }

    const now = performance.now();
    const dt = Math.max(1, now - d.t);
    const v = view.current;
    const isTouch = e.pointerType === 'touch';
    v.ry += dx * 0.4;
    if (!isTouch) v.rx -= dy * 0.25;
    v.vy = (dx * 0.4) / dt;
    v.vx = isTouch ? 0 : (-dy * 0.25) / dt;
    d.x = e.clientX;
    d.y = e.clientY;
    d.t = now;
    markInteract();
  };

  const endDrag = (e) => {
    const d = drag.current;
    if (!d.active || e.pointerId !== d.id) return;
    d.active = false;
    if (d.captured) {
      try {
        stageRef.current.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    // if the pointer rested before release, don't fling
    if (performance.now() - d.t > 80) {
      view.current.vx = 0;
      view.current.vy = 0;
    }
    markInteract();
  };

  // A click that ends a drag must not select a flat.
  const onClickCapture = (e) => {
    if (drag.current.moved) {
      e.stopPropagation();
      e.preventDefault();
      drag.current.moved = false;
    }
  };

  /* ---------------- controls ---------------- */
  const rotateBy = useCallback((deg) => {
    const v = view.current;
    v.tRy = (v.tRy ?? v.ry) + deg;
    v.vy = 0;
    markInteract();
  }, []);

  const tiltBy = useCallback((deg) => {
    const v = view.current;
    v.tRx = clamp((v.tRx ?? v.rx) + deg, -42, 6);
    v.vx = 0;
    markInteract();
  }, []);

  const zoomBy = useCallback((delta) => {
    const v = view.current;
    v.tZoom = clamp(v.tZoom + delta, ZOOM_MIN, ZOOM_MAX);
    markInteract();
  }, []);

  const resetView = useCallback(() => {
    const v = view.current;
    // rotate the short way back to the default angle
    const turns = Math.round((v.ry - DEFAULT_VIEW.ry) / 360);
    v.tRy = DEFAULT_VIEW.ry + turns * 360;
    v.tRx = DEFAULT_VIEW.rx;
    v.tZoom = DEFAULT_VIEW.zoom;
    v.vx = 0;
    v.vy = 0;
    markInteract();
  }, []);

  const onKeyDown = (e) => {
    const keys = {
      ArrowLeft: () => rotateBy(-20),
      ArrowRight: () => rotateBy(20),
      ArrowUp: () => tiltBy(-8),
      ArrowDown: () => tiltBy(8),
      '+': () => zoomBy(0.15),
      '=': () => zoomBy(0.15),
      '-': () => zoomBy(-0.15),
      0: resetView,
    };
    const action = keys[e.key];
    if (action) {
      e.preventDefault();
      action();
    }
  };

  const isDim = (flat) =>
    (focusFloor !== null && flat.floor !== focusFloor) || (filter !== 'all' && flat.status !== filter);

  const slabW = maxRowW + 28;
  const topIndex = floors.length - 1;

  return (
    <div className="tower3d">
      <div
        ref={stageRef}
        className="tower3d__stage"
        tabIndex={0}
        role="group"
        aria-label="3D tower. Drag or use the arrow keys to rotate, plus and minus to zoom. Click a flat to select it, click again to open it."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerEnter={() => { view.current.hovering = true; }}
        onPointerLeave={() => { view.current.hovering = false; }}
        onClickCapture={onClickCapture}
        onKeyDown={onKeyDown}
      >
        <div className="tower3d__spotlight" aria-hidden="true" />
        <div
          ref={sceneRef}
          className={`tower3d__scene${exploded ? ' is-exploded' : ''}`}
          style={{ '--center': center, '--slab-w': `${slabW}px` }}
        >
          {floors.map((fl) => {
            const floorDim = focusFloor !== null && fl.floor !== focusFloor;
            return (
              <div
                key={fl.floor}
                className={`t3-floor${floorDim ? ' is-dim' : ''}${focusFloor === fl.floor ? ' is-focus' : ''}`}
                style={{ '--i': fl.index, '--delay': `${fl.index * 110}ms` }}
              >
                <div className="t3-floor__inner">
                  {/* floor slab with the racing stripe */}
                  <div className="t3-box t3-slab" aria-hidden="true">
                    <Faces />
                  </div>

                  {fl.units.map((unit) => (
                    <Flat3D
                      key={unit.flat.id}
                      unit={unit}
                      selected={unit.flat.id === selectedId}
                      dimmed={isDim(unit.flat)}
                      onActivate={onActivate}
                    />
                  ))}

                  <button
                    type="button"
                    className={`t3-floor-tag${focusFloor === fl.floor ? ' is-active' : ''}`}
                    style={{ '--x': `${-fl.rowW / 2 - 58}px` }}
                    onClick={() => onFocusFloor?.(focusFloor === fl.floor ? null : fl.floor)}
                    aria-pressed={focusFloor === fl.floor}
                    aria-label={`Floor ${fl.floor}${focusFloor === fl.floor ? ', focused. Click to show all floors' : '. Click to focus this floor'}`}
                  >
                    <span className="t3-floor-tag__no">{String(fl.floor).padStart(2, '0')}</span>
                    <span className="t3-floor-tag__txt">Floor</span>
                  </button>

                  {fl.index === topIndex && (
                    <>
                      <div className="t3-box t3-roof" aria-hidden="true"><Faces /></div>
                      <div className="t3-box t3-roof-cap" aria-hidden="true"><Faces /></div>
                    </>
                  )}

                  {fl.index === 0 && (
                    <>
                      <div className="t3-box t3-plinth" aria-hidden="true"><Faces /></div>
                      <div className="t3-ground" aria-hidden="true" />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="tower3d__controls" role="toolbar" aria-label="3D view controls">
        <button type="button" className="t3-ctrl" onClick={() => rotateBy(-45)} aria-label="Rotate left">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" /></svg>
        </button>
        <button type="button" className="t3-ctrl" onClick={() => rotateBy(45)} aria-label="Rotate right">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v4h-4" /></svg>
        </button>
        <span className="tower3d__sep" aria-hidden="true" />
        <button type="button" className="t3-ctrl" onClick={() => zoomBy(-0.15)} aria-label="Zoom out">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
        </button>
        <button type="button" className="t3-ctrl" onClick={() => zoomBy(0.15)} aria-label="Zoom in">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <span className="tower3d__sep" aria-hidden="true" />
        {onToggleExplode && (
          <button
            type="button"
            className={`t3-ctrl t3-ctrl--text${exploded ? ' is-on' : ''}`}
            onClick={onToggleExplode}
            aria-pressed={exploded}
          >
            {exploded ? 'Stack floors' : 'Explode'}
          </button>
        )}
        <button type="button" className="t3-ctrl t3-ctrl--text" onClick={resetView}>
          Reset view
        </button>
      </div>
    </div>
  );
}

export default memo(Tower3D);
