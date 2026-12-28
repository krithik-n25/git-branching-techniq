import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../utils/format.js';
import './BookingSuccess.css';

const SPARKS = Array.from({ length: 12 }, (_, i) => i);

/** Shown in place of the form after a 201. A "Pure White" palette card. */
export default function BookingSuccess({ booking }) {
  const ref = useRef(null);

  // move focus here so keyboard / screen-reader users hear the confirmation
  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <section className="booking-success" ref={ref} tabIndex={-1} aria-labelledby="booking-success-title">
      <div className="booking-success__badge" aria-hidden="true">
        {SPARKS.map((i) => (
          <span key={i} className="booking-success__spark" style={{ '--a': `${i * 30}deg`, '--d': `${(i % 3) * 60}ms` }} />
        ))}
        <svg viewBox="0 0 52 52" className="booking-success__check">
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27 l7 7 l15 -16" />
        </svg>
      </div>

      <h2 className="booking-success__title" id="booking-success-title">Booking confirmed!</h2>
      <span className="booking-success__rule" aria-hidden="true" />

      <dl className="booking-success__list">
        <div>
          <dt>Booking ID</dt>
          <dd className="is-code">#{booking.booking_id}</dd>
        </div>
        <div>
          <dt>Flat</dt>
          <dd>{booking.flat_no}</dd>
        </div>
        <div>
          <dt>Buyer</dt>
          <dd>{booking.buyer_name}</dd>
        </div>
        <div>
          <dt>Token amount</dt>
          <dd>{formatPrice(booking.token_amount)}</dd>
        </div>
      </dl>

      <div className="booking-success__actions">
        <Link to="/bookings" className="btn btn--primary">
          View all bookings <span className="btn__arrow" aria-hidden="true">→</span>
        </Link>
        <Link to="/" className="btn booking-success__secondary">
          Back to tower
        </Link>
      </div>
    </section>
  );
}
