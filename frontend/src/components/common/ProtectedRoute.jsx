import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../../lib/api';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-ink-muted">
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
        <span>Verifying your session...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="bg-surface border border-border-subtle rounded-2xl p-8 text-center max-w-md mx-auto mt-10 shadow-xs space-y-4">
        <span className="w-12 h-12 rounded-2xl bg-red-50 text-status-cancelled border border-red-200 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-ink">Access Denied</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Your account role (<strong className="capitalize text-ink">{user.role}</strong>) does
            not have permission to open this portal.
          </p>
        </div>
        <Link
          to={getRoleHomePath(user.role)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors"
        >
          Go to Your Portal <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return children;
}
