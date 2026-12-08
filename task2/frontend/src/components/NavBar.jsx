import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="site-header">
      <nav className="navbar" aria-label="Main navigation">
        <Link to="/" className="brand" aria-label="MediSlot home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 42 42" role="presentation">
              <path d="M21 5.5v31M5.5 21h31" />
              <circle cx="21" cy="21" r="15.5" />
              <circle className="brand-heart" cx="21" cy="21" r="3" />
            </svg>
          </span>
          <span>Medi<span>Slot</span><small>CARE, IN YOUR TIME</small></span>
        </Link>
        <div className="nav-links">
          {!token && <NavLink to="/" end>Welcome</NavLink>}
          {token && <NavLink to="/book">Book a visit</NavLink>}
          {token && <NavLink to="/my-appointments">My appointments</NavLink>}
          {role === 'doctor' && <NavLink to="/doctor">Doctor space</NavLink>}
          {token && (
            <>
              <span className="who"><span className="who-dot" />{user.name}</span>
              <button className="logout-button" type="button" onClick={handleLogout}>Sign out</button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
