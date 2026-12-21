import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-ink-muted">
        Checking session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="bg-surface border border-border-subtle rounded-card p-6 text-center max-w-md mx-auto mt-8">
        <h2 className="text-lg font-bold text-status-cancelled">Access Denied</h2>
        <p className="mt-2 text-sm text-ink-muted">
          Your role (<strong>{user.role}</strong>) does not have permission to view this portal.
        </p>
      </div>
    );
  }

  return children;
}