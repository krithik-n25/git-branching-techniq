import './Legend.css';

const ITEMS = [
  { status: 'available', label: 'Available' },
  { status: 'booked', label: 'Booked' },
];

/**
 * Green = available, red = booked.
 * If `onFilterChange` is given, each item also works as a filter toggle
 * (click again to show all).
 */
export default function Legend({ filter = 'all', onFilterChange }) {
  const interactive = typeof onFilterChange === 'function';

  return (
    <ul className="legend" aria-label="Legend">
      {ITEMS.map(({ status, label }) => {
        const active = filter === status;
        const content = (
          <>
            <span className={`legend__swatch legend__swatch--${status}`} aria-hidden="true" />
            {label}
          </>
        );

        return (
          <li key={status}>
            {interactive ? (
              <button
                type="button"
                className={`legend__item legend__item--button${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => onFilterChange(active ? 'all' : status)}
                title={active ? 'Show all flats' : `Show only ${label.toLowerCase()} flats`}
              >
                {content}
              </button>
            ) : (
              <span className="legend__item">{content}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
