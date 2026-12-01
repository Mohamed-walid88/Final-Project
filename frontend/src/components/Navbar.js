import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getProfile, isLoggedIn, logout } from '../api';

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

  const navLinkStyle = ({ isActive }) => ({
    textDecoration: 'none',
    padding: '8px 12px',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: isActive ? 700 : 500,
    color: isActive ? '#b83b00' : '#374151',
    background: isActive ? '#fff3ed' : 'transparent',
    transition: 'all 0.15s ease',
  });

  return (
    <header
      style={{
        background: '#fff',
        borderBottom: '1px solid #e5e7eb',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 8px rgb(0 0 0 / 3%)',
      }}
    >
      <div
        style={{
          maxWidth: '1140px',
          margin: '0 auto',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            textDecoration: 'none',
            color: '#111827',
            fontWeight: 800,
            fontSize: '19px',
          }}
        >
          <span
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              background: '#b83b00',
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              fontWeight: 800,
            }}
          >
            UE
          </span>
          <span>UniEvents</span>
        </Link>

        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
          }}
        >
          <NavLink to="/" end style={navLinkStyle}>
            Home
          </NavLink>
          <NavLink to="/events" style={navLinkStyle}>
            Events
          </NavLink>
          <NavLink to="/clubs" style={navLinkStyle}>
            Clubs
          </NavLink>

          {loggedIn && role === 'student' && (
            <>
              <NavLink to="/my/dashboard" style={navLinkStyle}>
                My Dashboard
              </NavLink>
              <NavLink to="/my/history" style={navLinkStyle}>
                Attendance History
              </NavLink>
              <NavLink to="/basket" style={navLinkStyle}>
                Basket
              </NavLink>
            </>
          )}

          {loggedIn && role === 'organizer' && (
            <NavLink to="/organizer" style={navLinkStyle}>
              Organizer Panel
            </NavLink>
          )}

          {loggedIn && role === 'admin' && (
            <>
              <NavLink to="/admin" end style={navLinkStyle}>
                Admin Overview
              </NavLink>
              <NavLink to="/admin/users" style={navLinkStyle}>
                Users
              </NavLink>
              <NavLink to="/admin/moderation" style={navLinkStyle}>
                Moderation
              </NavLink>
            </>
          )}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {!loggedIn ? (
            <>
              <Link
                to="/login"
                style={{
                  textDecoration: 'none',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  background: '#fff',
                  color: '#1f2937',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                style={{
                  textDecoration: 'none',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  background: '#b83b00',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              >
                Join Now
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/profile"
                style={{
                  textDecoration: 'none',
                  padding: '7px 14px',
                  borderRadius: '6px',
                  background: '#f5f6f8',
                  border: '1px solid #e5e7eb',
                  color: '#111827',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>{user?.name || 'Profile'}</span>
                <span
                  style={{
                    fontSize: '11px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    background: '#fff3ed',
                    color: '#b83b00',
                    textTransform: 'capitalize',
                  }}
                >
                  {role}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  background: '#fff',
                  color: '#374151',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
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
