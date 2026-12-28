// F2 – Page 3: list of all bookings (/bookings)
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBookings } from '../api/api.js';
import { formatDate, formatPrice } from '../utils/format.js';
import BookingsTable from '../components/BookingsTable.jsx';
import StatePanel from '../components/StatePanel.jsx';
import './BookingsPage.css';

const SORTS = {
  newest: { label: 'Newest first', fn: (a, b) => new Date(b.booked_at) - new Date(a.booked_at) },
  oldest: { label: 'Oldest first', fn: (a, b) => new Date(a.booked_at) - new Date(b.booked_at) },
  token: { label: 'Highest token amount', fn: (a, b) => b.token_amount - a.token_amount },
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loadState, setLoadState] = useState('loading'); // loading | ready | error
  const [errorMsg, setErrorMsg] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const searchRef = useRef(null);

  const requestId = useRef(0);
  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoadState('loading');
    try {
      const data = await getBookings();
      if (id !== requestId.current) return;
      setBookings(Array.isArray(data) ? data : []);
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
      requestId.current += 1;
    };
  }, [load]);

  /* ---- summary, calculated from data ---- */
  const summary = useMemo(() => {
    const totalToken = bookings.reduce((sum, b) => sum + Number(b.token_amount || 0), 0);
    const latest = bookings.reduce(
      (best, b) => (!best || new Date(b.booked_at) > new Date(best.booked_at) ? b : best),
      null,
    );
    return { count: bookings.length, totalToken, latest };
  }, [bookings]);

  /* ---- search (buyer name or flat number, case-insensitive) + sort ---- */
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? bookings.filter(
          (b) => b.buyer_name.toLowerCase().includes(q) || b.flat_no.toLowerCase().includes(q),
        )
      : bookings;
    return filtered.slice().sort(SORTS[sort].fn);
  }, [bookings, query, sort]);

  const clearSearch = () => {
    setQuery('');
    searchRef.current?.focus();
  };

  const isReady = loadState === 'ready';

  return (
    <div className="bookings-page container">
      {/* ---- header ---- */}
      <header className="bookings-page__head">
        <div>
          <p className="eyebrow bookings-page__eyebrow">Shree Residency · Tower A</p>
          <h1 className="bookings-page__title">Bookings</h1>
        </div>

        <div className="b-stats" aria-live="polite">
          <div className="b-stat b-stat--powder">
            <span className="b-stat__label">Total bookings</span>
            <span className="b-stat__value">{isReady ? summary.count : '–'}</span>
            <span className="b-stat__rule" aria-hidden="true" />
            <span className="b-stat__code">FLATS SOLD</span>
          </div>
          <div className="b-stat b-stat--white">
            <span className="b-stat__label">Token collected</span>
            <span className="b-stat__value b-stat__value--money">
              {isReady ? formatPrice(summary.totalToken) : '–'}
            </span>
            <span className="b-stat__rule" aria-hidden="true" />
            <span className="b-stat__code">TOTAL INR</span>
          </div>
          <div className="b-stat b-stat--orange">
            <span className="b-stat__label">Latest booking</span>
            <span className="b-stat__value">{isReady && summary.latest ? summary.latest.flat_no : '–'}</span>
            <span className="b-stat__rule" aria-hidden="true" />
            <span className="b-stat__code b-stat__code--date">
              {isReady && summary.latest ? formatDate(summary.latest.booked_at) : 'NO BOOKINGS'}
            </span>
          </div>
        </div>
      </header>

      {/* ---- states ---- */}
      {loadState === 'loading' && <TableSkeleton />}

      {loadState === 'error' && (
        <StatePanel tone="error" title="We couldn't load the bookings" text={errorMsg || 'Something went wrong.'} role="alert">
          <button type="button" className="btn btn--primary" onClick={load}>
            Try again <span className="btn__arrow" aria-hidden="true">↻</span>
          </button>
        </StatePanel>
      )}

      {isReady && bookings.length === 0 && (
        <StatePanel tone="empty" icon="0" title="No bookings yet" text="When a flat is booked, it will show up here.">
          <Link to="/" className="btn btn--primary">
            Go to tower <span className="btn__arrow" aria-hidden="true">→</span>
          </Link>
        </StatePanel>
      )}

      {isReady && bookings.length > 0 && (
        <>
          {/* ---- toolbar ---- */}
          <div className="b-toolbar">
            <div className="b-search">
              <label htmlFor="booking-search" className="visually-hidden">
                Search by buyer name or flat number
              </label>
              <svg className="b-search__icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" />
              </svg>
              <input
                ref={searchRef}
                id="booking-search"
                type="search"
                className="b-search__input"
                placeholder="Search buyer or flat (e.g. Riya, A-302)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
              {query && (
                <button type="button" className="b-search__clear" onClick={clearSearch} aria-label="Clear search">
                  ×
                </button>
              )}
            </div>

            <div className="b-sort">
              <label htmlFor="booking-sort" className="b-sort__label">Sort</label>
              <select
                id="booking-sort"
                className="b-sort__select"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                {Object.entries(SORTS).map(([key, s]) => (
                  <option key={key} value={key}>{s.label}</option>
                ))}
              </select>
            </div>

            <p className="b-toolbar__count" aria-live="polite">
              Showing {visible.length} of {bookings.length}
            </p>
          </div>

          {visible.length > 0 ? (
            <BookingsTable bookings={visible} />
          ) : (
            <StatePanel icon="?" title={`No bookings match "${query.trim()}"`} text="Try a different name or flat number.">
              <button type="button" className="btn btn--ghost" onClick={clearSearch}>
                Clear search
              </button>
            </StatePanel>
          )}
        </>
      )}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="b-skel" role="status" aria-label="Loading bookings">
      <span className="f2-skeleton" style={{ height: 48, borderRadius: 999, maxWidth: 420 }} />
      <div className="b-skel__table">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="f2-skeleton" style={{ height: 52, opacity: 1 - i * 0.15 }} />
        ))}
      </div>
      <span className="visually-hidden">Loading bookings…</span>
    </div>
  );
}
