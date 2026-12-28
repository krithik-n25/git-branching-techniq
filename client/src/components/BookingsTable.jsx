import { formatDate, formatPrice } from '../utils/format.js';
import { formatPhone } from '../utils/f2helpers.js';
import './BookingsTable.css';

/**
 * Bookings table. Desktop: real <table> with a sticky header.
 * Mobile: the same rows restyled as stacked cards (data-label shows the column name).
 * Rows are not links: a Booking has flat_no, not the flat id (contract).
 */
export default function BookingsTable({ bookings }) {
  return (
    <div className="b-table-wrap">
      <table className="b-table">
        <caption className="visually-hidden">All bookings</caption>
        <thead>
          <tr>
            <th scope="col">Booking ID</th>
            <th scope="col">Flat</th>
            <th scope="col">Buyer</th>
            <th scope="col">Phone</th>
            <th scope="col" className="is-num">Token amount</th>
            <th scope="col">Booked on</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b, i) => (
            <tr key={b.booking_id} style={{ '--row-delay': `${Math.min(i, 12) * 40}ms` }}>
              <td data-label="Booking ID" className="b-table__id">#{b.booking_id}</td>
              <td data-label="Flat">
                <span className="b-table__flat">{b.flat_no}</span>
              </td>
              <td data-label="Buyer" className="b-table__buyer">{b.buyer_name}</td>
              <td data-label="Phone" className="b-table__phone">{formatPhone(b.phone)}</td>
              <td data-label="Token amount" className="is-num b-table__token">{formatPrice(b.token_amount)}</td>
              <td data-label="Booked on" className="b-table__date">{formatDate(b.booked_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
