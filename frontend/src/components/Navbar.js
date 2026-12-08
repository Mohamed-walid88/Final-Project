import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getProfile, isLoggedIn, logout } from '../api';
import '../styles/Navbar.css';

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const loggedIn = isLoggedIn();

  useEffect(() => {
    let isMounted = true;

    if (!loggedIn) {
      setUser(null);
      return;
    }

    getProfile()
      .then((profile) => {
        if (isMounted) setUser(profile || null);
      })
      .catch(() => {
        if (isMounted) setUser(null);
      });

    return () => {
      isMounted = false;
    };
  }, [loggedIn, location.pathname]);

  const handleSignOut = () => {
    logout();
    setUser(null);
    navigate('/login');
  };

  const role = user?.role || 'student';

  const linkClass = ({ isActive }) => (isActive ? 'navbar__link active' : 'navbar__link');

  if (!loggedIn || ["/", "/login", "/register"].includes(location.pathname)) {
    return null;
  }

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="brand">
          <span className="brand__mark">UE</span>
          <span>UniEvents</span>
        </Link>

        <nav className="navbar__links" aria-label="Main">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/events" className={linkClass}>
            Events
          </NavLink>
          <NavLink to="/clubs" className={linkClass}>
            Clubs
          </NavLink>

          {loggedIn && role === 'student' && (
            <>
              <NavLink to="/my/dashboard" className={linkClass}>
                My Dashboard
              </NavLink>
              <NavLink to="/my/history" className={linkClass}>
                Attendance History
              </NavLink>
              <NavLink to="/basket" className={linkClass}>
                Basket
              </NavLink>
            </>
          )}

          {loggedIn && role === 'organizer' && (
            <>
              <NavLink to="/organizer" end className={linkClass}>
                Organizer Panel
              </NavLink>
              <NavLink to="/organizer/timeline" className={linkClass}>
                Timeline
              </NavLink>
            </>
          )}

          {loggedIn && role === 'admin' && (
            <>
              <NavLink to="/admin" end className={linkClass}>
                Admin Overview
              </NavLink>
              <NavLink to="/admin/users" className={linkClass}>
                Users
              </NavLink>
              <NavLink to="/admin/moderation" className={linkClass}>
                Moderation
              </NavLink>
            </>
          )}
        </nav>

        <div className="navbar__actions">
          {!loggedIn ? (
            <>
              <Link to="/login" className="btn btn--ghost">
                Sign In
              </Link>
              <Link to="/register" className="btn btn--primary">
                Join Now
              </Link>
            </>
          ) : (
            <>
              <Link to="/profile" className="navbar__profile">
                <span>{user?.name || 'Profile'}</span>
                <span className="navbar__role">{role}</span>
              </Link>
              <button type="button" onClick={handleSignOut} className="btn btn--outline btn--sm">
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
