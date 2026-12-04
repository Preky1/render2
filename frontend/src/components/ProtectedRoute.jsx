import { Navigate } from 'react-router-dom';
import { getToken, getCurrentUser } from '../services/authService';

// role: 'admin' | 'student' | undefined (any authenticated user)
export default function ProtectedRoute({ children, role }) {
  const token = getToken();
  const user = getCurrentUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    // Wrong role: redirect to their home
    const home = user.role === 'admin' ? '/app/dashboard' : '/student/dashboard';
    return <Navigate to={home} replace />;
  }

  return children;
}
