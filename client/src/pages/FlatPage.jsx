// F2 – placeholder only. F2 replaces this with the flat details + booking form.
import { Link, useParams } from 'react-router-dom';

export default function FlatPage() {
  const { id } = useParams();

  return (
    <section className="container placeholder">
      <p className="eyebrow">Flat #{id}</p>
      <h1 className="placeholder__title">Flat details – coming soon (F2)</h1>
      <Link to="/" className="btn btn--ghost">
        <span aria-hidden="true">←</span> Back to the tower
      </Link>
    </section>
  );
}
