import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useReadingList();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="site-header">
      <nav className="nav" aria-label="Main">
        <Link to="/" className="brand">
          📚 Library Catalog
        </Link>

        <div className="nav-links">
          <NavLink to="/" end>
            Catalog
          </NavLink>
          <NavLink to="/reading-list">
            Reading list
            <span className="count-badge" aria-label={`${count} books in your reading list`}>
              {count}
            </span>
          </NavLink>
          <NavLink to="/book-space">Book a space</NavLink>
          {user && <NavLink to="/my-requests">My requests</NavLink>}
          {user?.role === 'LIBRARIAN' && (
            <>
              <NavLink to="/admin/borrow-requests">Admin: Loans</NavLink>
              <NavLink to="/admin/bookings">Admin: Bookings</NavLink>
            </>
          )}
        </div>

        <div className="nav-auth">
          {user ? (
            <>
              <span className="who">Hi, {user.name}</span>
              <button type="button" className="btn-outline" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <Link to="/register" className="btn-solid">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}