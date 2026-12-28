import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import './Navbar.css';

const linkClass = ({ isActive }) => `navbar__link${isActive ? ' is-active' : ''}`;

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`navbar${scrolled ? ' is-scrolled' : ''}`}>
      <nav className="navbar__inner container" aria-label="Main">
        <Link to="/" className="navbar__brand" aria-label="Shree Residency – home">
          <span className="navbar__logo" aria-hidden="true">
            <span className="navbar__logo-stripe" />
          </span>
          <span className="navbar__name">Shree Residency</span>
        </Link>

        <div className="navbar__links">
          <NavLink to="/" end className={linkClass}>
            Tower
          </NavLink>
          <NavLink to="/bookings" className={linkClass}>
            Bookings
          </NavLink>
        </div>
      </nav>
    </header>
  );
}
