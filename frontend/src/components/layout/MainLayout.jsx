import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Recycle, MapPin, User, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function MainLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [city, setCity] = useState('Guwahati');
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const portalLink =
    user?.role === 'admin'
      ? { label: 'Admin Panel', to: '/admin' }
      : user?.role === 'partner'
        ? { label: 'Partner Jobs', to: '/partner' }
        : { label: 'My Pickups', to: '/dashboard' };

  const navLinks = [
    { label: 'Rate Card', to: '/rates' },
    { label: 'Book Pickup', to: '/book' },
    portalLink,
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface-muted text-ink">
      <header className="sticky top-0 z-40 bg-surface border-b border-border-subtle">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-brand-700">
            <Recycle className="w-6 h-6 text-brand-600" />
            <span>Scrapwale Bhaiya</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`transition-colors ${
                  pathname === link.to ? 'text-brand-600' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-btn bg-surface-muted border border-border-subtle text-sm">
              <MapPin className="w-4 h-4 text-brand-600" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="bg-transparent outline-none font-medium cursor-pointer"
              >
                <option value="Guwahati">Guwahati</option>
                <option value="Patna">Patna</option>
              </select>
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-100 text-xs font-semibold capitalize">
                  {user.role}
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn border border-border-subtle text-sm font-medium text-ink-muted hover:text-status-cancelled hover:border-red-200 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition-colors"
              >
                <User className="w-4 h-4" />
                Login
              </Link>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-btn text-ink-muted hover:bg-surface-muted"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden bg-surface border-t border-border-subtle px-4 py-4 space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <span className="text-sm text-ink-muted flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-brand-600" /> City
              </span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="px-2 py-1 rounded-btn border border-border-subtle text-sm font-medium"
              >
                <option value="Guwahati">Guwahati</option>
                <option value="Patna">Patna</option>
              </select>
            </div>

            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-ink hover:text-brand-600"
              >
                {link.label}
              </Link>
            ))}

            {user ? (
              <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
                <span className="text-xs font-semibold capitalize px-2.5 py-1 rounded-full bg-brand-50 text-brand-700">
                  Logged in as {user.role}
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 text-sm font-medium text-status-cancelled"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center py-2.5 rounded-btn bg-brand-600 text-white text-sm font-medium"
              >
                Login / Sign Up
              </Link>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 sm:py-8">
        <Outlet context={{ city, setCity }} />
      </main>

      <footer className="bg-surface border-t border-border-subtle py-6 text-center text-xs text-ink-muted">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} Scrapwale Bhaiya. Serving Guwahati & Patna.</p>
          <p>Calibrated Digital Weighing • Instant UPI Payouts</p>
        </div>
      </footer>
    </div>
  );
}