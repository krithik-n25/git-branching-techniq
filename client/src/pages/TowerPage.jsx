import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFlats } from '../api/api.js';
import { formatPrice } from '../utils/format.js';
import Legend from '../components/Legend.jsx';
import FlatBox from '../components/FlatBox.jsx';
import Tower3D from '../components/Tower3D.jsx';
import './TowerPage.css';

export default function TowerPage() {
  const navigate = useNavigate();

  const [flats, setFlats] = useState([]);
  const [loadState, setLoadState] = useState('loading'); // 'loading' | 'error' | 'ready'
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all' | 'available' | 'booked'
  const [focusFloor, setFocusFloor] = useState(null);
  const [exploded, setExploded] = useState(false);

  /* -------- data: fetched every time the page opens -------- */
  const requestId = useRef(0);
  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoadState('loading');
    try {
      const data = await getFlats();
      if (id !== requestId.current) return;
      setFlats(Array.isArray(data) ? data : []);
      setLoadState('ready');
    } catch (err) {
      if (id !== requestId.current) return;
      setErrorMsg(err.message);
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1; // ignore results that arrive after leaving the page
    };
  }, [load]);

  /* -------- derived from data (never hard-coded) -------- */
  const counts = useMemo(
    () => ({
      total: flats.length,
      available: flats.filter((f) => f.status === 'available').length,
      booked: flats.filter((f) => f.status === 'booked').length,
    }),
    [flats],
  );

  const floors = useMemo(() => {
    const byFloor = new Map();
    flats.forEach((f) => {
      if (!byFloor.has(f.floor)) byFloor.set(f.floor, []);
      byFloor.get(f.floor).push(f);
    });
    return [...byFloor.entries()]
      .sort((a, b) => b[0] - a[0]) // top floor first, like a real building
      .map(([floor, list]) => ({
        floor,
        flats: list.slice().sort((a, b) => a.flat_no.localeCompare(b.flat_no)),
      }));
  }, [flats]);

  const selected = useMemo(() => flats.find((f) => f.id === selectedId) || null, [flats, selectedId]);

  /* -------- interactions -------- */
  const openFlat = useCallback((flat) => navigate(`/flat/${flat.id}`), [navigate]);

  // 3D tower: first click selects, clicking the selected flat again opens it
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  const activateIn3D = useCallback(
    (flat) => {
      if (selectedRef.current === flat.id) openFlat(flat);
      else setSelectedId(flat.id);
    },
    [openFlat],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
        setFocusFloor(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const exploreTower = () => {
    setExploded((v) => !v);
    document.getElementById('tower-3d')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const isDim = (flat) =>
    (filter !== 'all' && flat.status !== filter) || (focusFloor !== null && flat.floor !== focusFloor);

  const isReady = loadState === 'ready';

  return (
    <div className="tower-page">
      {/* ======================= HERO ======================= */}
      <section className="hero container">
        <div className="hero__copy">
          <p className="eyebrow hero__eyebrow">The art of</p>
          <h1 className="hero__title">Tower A</h1>
          <p className="hero__lead">
            Shree Residency. Five floors, twenty homes, timeless design and the pure calm of coming home.
          </p>

          {/* summary – palette-card style, counts come from data */}
          <div className="hero__stats" aria-live="polite">
            <div className="stat-card stat-card--powder">
              <span className="stat-card__label">Total</span>
              <span className="stat-card__value">{isReady ? counts.total : '–'}</span>
              <span className="stat-card__rule" aria-hidden="true" />
              <span className="stat-card__code">FLATS</span>
            </div>
            <div className="stat-card stat-card--white">
              <span className="stat-card__label">Available</span>
              <span className="stat-card__value">{isReady ? counts.available : '–'}</span>
              <span className="stat-card__rule" aria-hidden="true" />
              <span className="stat-card__code">
                <span className="stat-card__dot stat-card__dot--available" aria-hidden="true" />
                OPEN
              </span>
            </div>
            <div className="stat-card stat-card--orange">
              <span className="stat-card__label">Booked</span>
              <span className="stat-card__value">{isReady ? counts.booked : '–'}</span>
              <span className="stat-card__rule" aria-hidden="true" />
              <span className="stat-card__code">
                <span className="stat-card__dot stat-card__dot--booked" aria-hidden="true" />
                SOLD
              </span>
            </div>
          </div>
          <p className="hero__summary">
            {isReady
              ? `Total ${counts.total} · Available ${counts.available} · Booked ${counts.booked}`
              : loadState === 'error'
                ? 'Flat data unavailable right now'
                : 'Loading flats…'}
          </p>

          <Legend filter={filter} onFilterChange={setFilter} />

          <div className="hero__ctas">
            <button type="button" className="btn btn--primary" onClick={exploreTower} disabled={!isReady}>
              {exploded ? 'Stack the floors' : 'Explore the tower'}
              <span className="btn__arrow" aria-hidden="true">→</span>
            </button>
            <a href="#floor-plan" className="btn btn--ghost">
              Floor plan
            </a>
          </div>
        </div>

        <div className="hero__visual" id="tower-3d">
          {loadState === 'loading' && <TowerSkeleton />}

          {loadState === 'error' && (
            <div className="state-card" role="alert">
              <p className="state-card__title">We couldn&apos;t load the tower</p>
              <p className="state-card__text">{errorMsg || 'Something went wrong.'}</p>
              <button type="button" className="btn btn--primary" onClick={load}>
                Try again <span className="btn__arrow" aria-hidden="true">↻</span>
              </button>
            </div>
          )}

          {isReady && (
            <>
              <Tower3D
                flats={flats}
                selectedId={selectedId}
                filter={filter}
                focusFloor={focusFloor}
                exploded={exploded}
                onActivate={activateIn3D}
                onFocusFloor={setFocusFloor}
                onToggleExplode={() => setExploded((v) => !v)}
              />
              <SelectedCard flat={selected} onOpen={openFlat} onClose={() => setSelectedId(null)} />
            </>
          )}
        </div>
      </section>

      {/* ======================= FLOOR PLAN GRID ======================= */}
      <section className="plan container" id="floor-plan" aria-labelledby="plan-title">
        <div className="plan__head">
          <div>
            <p className="eyebrow plan__eyebrow">Floor plan</p>
            <h2 className="plan__title" id="plan-title">Choose your home</h2>
          </div>
          <Legend filter={filter} onFilterChange={setFilter} />
        </div>

        {loadState === 'loading' && <GridSkeleton />}

        {loadState === 'error' && (
          <div className="state-card state-card--inline" role="alert">
            <p className="state-card__text">The floor plan will appear once the flats load.</p>
            <button type="button" className="btn btn--ghost" onClick={load}>
              Try again
            </button>
          </div>
        )}

        {isReady && floors.length === 0 && (
          <div className="state-card state-card--inline">
            <p className="state-card__text">No flats found yet.</p>
          </div>
        )}

        {isReady && floors.length > 0 && (
          <div className="plan__scroller">
            <div className="tower-grid" role="list">
              {floors.map(({ floor, flats: row }, rowIndex) => (
                <div
                  key={floor}
                  className={`tower-grid__row${focusFloor === floor ? ' is-focus' : ''}`}
                  role="listitem"
                  style={{ '--row-delay': `${rowIndex * 70}ms` }}
                >
                  <button
                    type="button"
                    className="tower-grid__floor"
                    onClick={() => setFocusFloor(focusFloor === floor ? null : floor)}
                    aria-pressed={focusFloor === floor}
                    title="Highlight this floor in the 3D tower"
                  >
                    Floor {floor}
                  </button>
                  <div className="tower-grid__flats">
                    {row.map((flat) => (
                      <FlatBox
                        key={flat.id}
                        flat={flat}
                        selected={flat.id === selectedId}
                        dimmed={isDim(flat)}
                        onOpen={openFlat}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------------- small pieces ---------------- */

function SelectedCard({ flat, onOpen, onClose }) {
  if (!flat) {
    return (
      <div className="selected-card selected-card--hint">
        <span className="selected-card__hint-icon" aria-hidden="true">↻</span>
        <p>
          <strong>Drag</strong> to rotate · <strong>Click</strong> a flat to select ·{' '}
          <strong>Click again</strong> to open
        </p>
      </div>
    );
  }

  return (
    <div className={`selected-card selected-card--${flat.status}`} key={flat.id} aria-live="polite">
      <div className="selected-card__id">
        <p className="selected-card__meta">
          Floor {flat.floor} · {flat.type}
        </p>
        <p className="selected-card__title">{flat.flat_no}</p>
      </div>
      <span className="selected-card__rule" aria-hidden="true" />
      <div className="selected-card__info">
        <p className="selected-card__code">{flat.area_sqft.toLocaleString('en-IN')} SQ FT</p>
        <p className="selected-card__price">{formatPrice(flat.price)}</p>
      </div>
      <span className={`status-chip status-chip--${flat.status}`}>
        {flat.status === 'available' ? 'Available' : 'Booked'}
      </span>
      <button type="button" className="btn btn--primary btn--sm selected-card__cta" onClick={() => onOpen(flat)}>
        View details <span className="btn__arrow" aria-hidden="true">→</span>
      </button>
      <button type="button" className="selected-card__close" onClick={onClose} aria-label="Clear selection">
        ×
      </button>
    </div>
  );
}

function TowerSkeleton() {
  return (
    <div className="tower-skeleton" aria-label="Loading tower" role="status">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="tower-skeleton__floor" style={{ '--i': i }}>
          {[0, 1, 2, 3].map((k) => (
            <span key={k} className="skeleton" />
          ))}
        </div>
      ))}
      <span className="visually-hidden">Loading flats…</span>
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="tower-grid" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="tower-grid__row">
          <span className="skeleton skeleton--label" />
          <div className="tower-grid__flats">
            {[0, 1, 2, 3].map((k) => (
              <span key={k} className="skeleton skeleton--box" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
