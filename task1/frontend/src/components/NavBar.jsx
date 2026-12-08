import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <Link to="/" className="brand">MediSlot</Link>
      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}
        <Link to="/book">Book Appointment</Link>
        <Link to="/my-appointments">My Appointments</Link>
        {role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
        {token && (
          <>
            <span className="who">{user.name} ({role})</span>
            <button type="button" onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
}
