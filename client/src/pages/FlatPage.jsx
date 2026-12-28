// F2 – Page 2: flat details + booking form (/flat/:id)
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getFlatById } from '../api/api.js';
import { isValidFlatId } from '../utils/f2helpers.js';
import FlatInfoCard from '../components/FlatInfoCard.jsx';
import BookingForm from '../components/BookingForm.jsx';
import BookingSuccess from '../components/BookingSuccess.jsx';
import StatePanel from '../components/StatePanel.jsx';
import './FlatPage.css';

// The contract's 404 text. Used to tell "not found" apart from other errors.
const NOT_FOUND_MSG = 'Flat not found';

export default function FlatPage() {
  const { id } = useParams();
  const validId = isValidFlatId(id);

  const [flat, setFlat] = useState(null);
  const [loadState, setLoadState] = useState(validId ? 'loading' : 'notfound'); // loading | ready | notfound | error
  const [loadError, setLoadError] = useState('');
  const [apiError, setApiError] = useState(null); // banner text from createBooking
  const [booking, setBooking] = useState(null); // success result

  const requestId = useRef(0);

  /** silent = keep the page on screen (used after booking / after an error) */
  const load = useCallback(
    async (silent = false) => {
      if (!validId) {
        setLoadState('notfound');
        return;
      }
      const reqId = ++requestId.current;
      if (!silent) setLoadState('loading');
      try {
        const data = await getFlatById(Number(id));
        if (reqId !== requestId.current) return;
        setFlat(data);
        setLoadState('ready');
      } catch (err) {
        if (reqId !== requestId.current) return;
        if (silent) return; // keep showing what we have; the banner already explains
        if (err.message === NOT_FOUND_MSG) {
          setLoadState('notfound');
        } else {
          setLoadError(err.message);
          setLoadState('error');
        }
      }
    },
    [id, validId],
  );

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  const handleSuccess = useCallback(
    (result) => {
      setApiError(null);
      setBooking(result);
      load(true); // badge switches to "Booked"
    },
    [load],
  );

  const handleError = useCallback(
    (message) => {
      setApiError(message);
      // On 409 the flat is booked now: re-fetch so the page shows the booked view.
      // For 400 / network errors the flat is unchanged, so the form (and typed values) stay.
      if (message) load(true);
    },
    [load],
  );

  return (
    <div className="flat-page container">
      <div className="flat-page__top">
        <Link to="/" className="flat-page__back">
          <span aria-hidden="true">←</span> Back to tower
        </Link>
        <nav className="flat-page__crumbs" aria-label="Breadcrumb">
          <Link to="/">Tower A</Link>
          {flat && loadState === 'ready' && (
            <>
              <span aria-hidden="true">/</span>
              <span>Floor {flat.floor}</span>
              <span aria-hidden="true">/</span>
              <span className="is-current" aria-current="page">{flat.flat_no}</span>
            </>
          )}
        </nav>
      </div>

      {loadState === 'loading' && <FlatSkeleton />}

      {loadState === 'notfound' && (
        <StatePanel icon="?" title="Flat not found" text={`There is no flat with id "${id}" in Tower A.`} role="alert">
          <Link to="/" className="btn btn--primary">
            Back to tower <span className="btn__arrow" aria-hidden="true">→</span>
          </Link>
        </StatePanel>
      )}

      {loadState === 'error' && (
        <StatePanel tone="error" title="We couldn't load this flat" text={loadError || 'Something went wrong.'} role="alert">
          <button type="button" className="btn btn--primary" onClick={() => load()}>
            Try again <span className="btn__arrow" aria-hidden="true">↻</span>
          </button>
          <Link to="/" className="btn btn--ghost">Back to tower</Link>
        </StatePanel>
      )}

      {loadState === 'ready' && flat && (
        <div className="flat-page__grid">
          <FlatInfoCard flat={flat} />

          <div className="flat-page__side">
            {apiError && (
              <div className="flat-page__banner" role="alert">
                <span className="flat-page__banner-icon" aria-hidden="true">!</span>
                <p>{apiError}</p>
                <button
                  type="button"
                  className="flat-page__banner-close"
                  onClick={() => setApiError(null)}
                  aria-label="Dismiss message"
                >
                  ×
                </button>
              </div>
            )}

            {booking ? (
              <BookingSuccess booking={booking} />
            ) : flat.status === 'available' ? (
              <BookingForm flat={flat} onSuccess={handleSuccess} onError={handleError} />
            ) : (
              <div className="booked-notice">
                <span className="booked-notice__icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                  </svg>
                </span>
                <h2 className="booked-notice__title">This flat is already booked.</h2>
                <p className="booked-notice__text">
                  {flat.flat_no} has a confirmed booking. Pick another available flat from the tower.
                </p>
                <div className="booked-notice__actions">
                  <Link to="/bookings" className="btn btn--primary">
                    View bookings <span className="btn__arrow" aria-hidden="true">→</span>
                  </Link>
                  <Link to="/" className="btn btn--ghost">Choose another flat</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FlatSkeleton() {
  return (
    <div className="flat-page__grid" role="status" aria-label="Loading flat">
      <div className="flat-skel">
        <span className="f2-skeleton" style={{ width: '40%', height: 14 }} />
        <span className="f2-skeleton" style={{ width: '60%', height: 56, marginTop: 20 }} />
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="f2-skeleton" style={{ height: 20, marginTop: i === 0 ? 32 : 16 }} />
        ))}
      </div>
      <div className="flat-skel">
        <span className="f2-skeleton" style={{ width: '35%', height: 14 }} />
        <span className="f2-skeleton" style={{ width: '55%', height: 32, marginTop: 12 }} />
        {[0, 1, 2].map((i) => (
          <span key={i} className="f2-skeleton" style={{ height: 50, marginTop: 28 }} />
        ))}
        <span className="f2-skeleton" style={{ height: 52, marginTop: 28, borderRadius: 999 }} />
      </div>
      <span className="visually-hidden">Loading flat…</span>
    </div>
  );
}
