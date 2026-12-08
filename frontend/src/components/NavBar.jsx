import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => {
    logout();
    navigate('/');
  };
  return (
    <nav className="navbar">
      <div className="nav-brand">MediSlot Clinic</div>
      <div className="nav-links">
        <Link to="/">Login</Link>
        <Link to="/book">Book Appointment</Link>
        <Link to="/my-appointments">My Appointments</Link>
        {role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
        {token && (
          <>
            <span>{user?.name} ({role})</span>
            <button type="button" className="secondary" onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
};

export default NavBar;

