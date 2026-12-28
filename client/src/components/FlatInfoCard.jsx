import { formatPrice } from '../utils/format.js';
import { formatArea, formatPricePerSqft } from '../utils/f2helpers.js';
import StatusBadge from './StatusBadge.jsx';
import './FlatInfoCard.css';

// The contract defines floors 1–5 for Tower A.
const TOTAL_FLOORS = 5;

export default function FlatInfoCard({ flat }) {
  const details = [
    { label: 'Floor', value: flat.floor },
    { label: 'Type', value: flat.type },
    { label: 'Area', value: formatArea(flat.area_sqft) },
    { label: 'Price', value: formatPrice(flat.price), strong: true },
    { label: 'Price per sq ft', value: formatPricePerSqft(flat.price, flat.area_sqft) },
  ];

  const floors = Array.from({ length: TOTAL_FLOORS }, (_, i) => TOTAL_FLOORS - i); // 5..1

  return (
    <article className={`flat-info flat-info--${flat.status}`} aria-labelledby="flat-info-title">
      <div className="flat-info__head">
        <p className="eyebrow flat-info__eyebrow">Tower A · Floor {flat.floor}</p>
        <StatusBadge status={flat.status} />
      </div>

      <h1 className="flat-info__no" id="flat-info-title">{flat.flat_no}</h1>
      <span className="flat-info__rule" aria-hidden="true" />

      <div className="flat-info__body">
        <dl className="flat-info__list">
          {details.map((d) => (
            <div className="flat-info__row" key={d.label}>
              <dt>{d.label}</dt>
              <dd className={d.strong ? 'is-strong' : undefined}>{d.value}</dd>
            </div>
          ))}
        </dl>

        {/* mini floor indicator – current floor highlighted */}
        <div className="floor-meter" role="img" aria-label={`Floor ${flat.floor} of ${TOTAL_FLOORS}`}>
          {floors.map((f) => (
            <span key={f} className={`floor-meter__bar${f === flat.floor ? ' is-current' : ''}`}>
              <span className="floor-meter__no">{String(f).padStart(2, '0')}</span>
            </span>
          ))}
          <span className="floor-meter__base" />
        </div>
      </div>
    </article>
  );
}
