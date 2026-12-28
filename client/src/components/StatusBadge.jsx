import './StatusBadge.css';

/** "Available" / "Booked" pill, same colours as the tower boxes. */
export default function StatusBadge({ status, size = 'md' }) {
  const isAvailable = status === 'available';
  return (
    <span className={`status-badge status-badge--${isAvailable ? 'available' : 'booked'} status-badge--${size}`}>
      <span className="status-badge__dot" aria-hidden="true" />
      {isAvailable ? 'Available' : 'Booked'}
    </span>
  );
}
