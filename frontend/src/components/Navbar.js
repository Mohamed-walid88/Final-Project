import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { isLoggedIn, logout } from "../api";
import "./Navbar.css";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const loggedIn = isLoggedIn();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

    const linkClass = ({ isActive }) =>
    isActive ? "top-navbar__link top-navbar__link--active" : "top-navbar__link";

  if (!loggedIn || ["/", "/login", "/register"].includes(location.pathname)) {
    return null;
  }

  return (
    <header className="top-navbar">
      <div className="top-navbar__inner">
        <NavLink to="/events" className="top-navbar__brand">
          Campus Events
        </NavLink>

          <nav
          key={location.pathname}
          className="top-navbar__links"
          aria-label="Main navigation"
          >          
<NavLink to="/events" className={linkClass}>
            Events
          </NavLink>

          {loggedIn ? (
            <>
              <NavLink to="/basket" className={linkClass}>
                Basket
              </NavLink>
              <NavLink to="/my/dashboard" className={linkClass}>
                My Dashboard
              </NavLink>
              <NavLink to="/my/history" className={linkClass}>
                Attendance History
              </NavLink>
              <NavLink to="/profile" className={linkClass}>
                Profile
              </NavLink>
              <button
                type="button"
                className="top-navbar__logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Login
              </NavLink>
              <NavLink to="/register" className={linkClass}>
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}