import { Link, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import TowerPage from './pages/TowerPage.jsx';
import FlatPage from './pages/FlatPage.jsx';
import BookingsPage from './pages/BookingsPage.jsx';

function NotFound() {
  return (
    <section className="container placeholder">
      <p className="eyebrow">Error 404</p>
      <h1 className="placeholder__title">Page not found</h1>
      <Link to="/" className="btn btn--primary">
        Back to the tower <span className="btn__arrow" aria-hidden="true">→</span>
      </Link>
    </section>
  );
}

export default function App() {
  const location = useLocation();

  return (
    <>
      <Navbar />
      {/* key = pathname, so every route change replays the page-in transition */}
      <main className="page" key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<TowerPage />} />
          <Route path="/flat/:id" element={<FlatPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}
