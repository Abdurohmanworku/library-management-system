import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// No token -> /login. With `roles`, also require one of those roles.
// (The API enforces the same rules; this only hides pages that would fail.)
export default function ProtectedRoute({ children, roles }) {
  const { token, user } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user?.role)) {
    return (
      <div className="state-box error" role="alert">
        <h2>Access denied</h2>
        <p>This page is only for library staff.</p>
        <Link to="/">Back to the catalog</Link>
      </div>
    );
  }

  return children;
}