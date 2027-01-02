import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Recycle,
  MapPin,
  User,
  LogOut,
  ArrowRight,
  ShieldCheck,
  Scale,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function MainLayout({ city: propCity, setCity: propSetCity }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [fallbackCity, setFallbackCity] = useState('Guwahati');
  const city = propCity || fallbackCity;
  const setCity = propSetCity || setFallbackCity;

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

  const sectionLink = (hash) => (pathname === '/' ? hash : `/${hash}`);

  const centerNav = [
    { label: 'How It Works', to: sectionLink('#how-it-works'), isHash: true },
    { label: 'Live Rates', to: '/rates', isHash: false },
    { label: 'Service Zones', to: sectionLink('#service-zones'), isHash: true },
    { label: 'FAQ', to: sectionLink('#faq'), isHash: true },
  ];

  const isHome = pathname === '/';

  return (
    <div className="min-h-screen flex flex-col bg-surface-muted text-ink">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand Logo */}
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 group"
            aria-label="KabadUncle Home"
          >
            <span className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm group-hover:bg-brand-700 transition-colors">
              <Recycle className="w-5 h-5" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-extrabold text-base tracking-tight text-ink">
                Kabad<span className="text-brand-600">Uncle</span>
              </span>
              <span className="text-[10px] font-medium text-ink-muted tracking-wide uppercase mt-0.5">
                Doorstep Recycling
              </span>
            </span>
          </Link>

          {/* Center: Navigation */}
          <nav className="hidden lg:flex items-center gap-1 text-sm font-medium">
            {centerNav.map((item) =>
              item.isHash ? (
                <a
                  key={item.label}
                  href={item.to}
                  className="px-3 py-2 rounded-btn text-ink-secondary hover:text-brand-700 hover:bg-brand-50/70 transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`px-3 py-2 rounded-btn transition-colors ${
                    pathname === item.to
                      ? 'text-brand-700 bg-brand-50 font-semibold'
                      : 'text-ink-secondary hover:text-brand-700 hover:bg-brand-50/70'
                  }`}
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          {/* Right: City Selector + Primary CTA + Role/Login */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-btn bg-surface-muted border border-border-subtle text-sm hover:border-border-strong transition-colors">
              <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Select city"
                className="bg-transparent outline-none font-semibold text-xs text-ink cursor-pointer pr-1"
              >
                <option value="Guwahati">Guwahati</option>
                <option value="Patna">Patna</option>
              </select>
            </div>

            <Link
              to="/book"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-brand-600 text-white text-xs sm:text-sm font-semibold hover:bg-brand-700 transition-colors shadow-xs"
            >
              Book Pickup
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to={portalLink.to}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-btn border text-xs font-semibold transition-colors ${
                    pathname === portalLink.to
                      ? 'border-brand-600 bg-brand-50 text-brand-700'
                      : 'border-border-subtle bg-surface text-ink hover:bg-surface-muted'
                  }`}
                >
                  <User className="w-3.5 h-3.5 text-brand-600" />
                  <span>{portalLink.label}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[10px] capitalize">
                    {user.role}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Logout"
                  aria-label="Logout"
                  className="p-2 rounded-btn border border-border-subtle text-ink-muted hover:text-status-cancelled hover:border-red-200 hover:bg-red-50/50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn border border-border-subtle bg-surface text-ink text-xs sm:text-sm font-semibold hover:bg-surface-muted transition-colors"
              >
                <User className="w-3.5 h-3.5 text-ink-muted" />
                Login
              </Link>
            )}
          </div>

          {/* Mobile / Tablet Controls */}
          <div className="flex lg:hidden items-center gap-2">
            <div className="flex md:hidden items-center gap-1 px-2 py-1 rounded-btn bg-surface-muted border border-border-subtle">
              <MapPin className="w-3.5 h-3.5 text-brand-600" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Select city"
                className="bg-transparent outline-none text-xs font-semibold text-ink"
              >
                <option value="Guwahati">Guwahati</option>
                <option value="Patna">Patna</option>
              </select>
            </div>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-btn text-ink-secondary hover:bg-surface-muted border border-border-subtle cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-surface border-t border-border-subtle px-4 py-4 space-y-2 shadow-lg">
            {centerNav.map((item) =>
              item.isHash ? (
                <a
                  key={item.label}
                  href={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-btn text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand-700"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-btn text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand-700"
                >
                  {item.label}
                </Link>
              )
            )}

            <div className="pt-2 border-t border-border-subtle space-y-2">
              <Link
                to="/book"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
              >
                Book Pickup <ArrowRight className="w-4 h-4" />
              </Link>

              {user ? (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <Link
                    to={portalLink.to}
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2 rounded-btn border border-border-subtle text-xs font-semibold text-ink hover:bg-surface-muted"
                  >
                    {portalLink.label} ({user.role})
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-btn border border-red-200 text-xs font-semibold text-status-cancelled hover:bg-red-50"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Logout
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block w-full text-center py-2.5 rounded-btn border border-border-subtle text-ink text-sm font-semibold hover:bg-surface-muted"
                >
                  Login / Sign Up
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 w-full ${
          isHome ? 'max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8' : 'max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10'
        }`}
      >
        <Outlet context={{ city, setCity }} />
      </main>

      {/* Clean Structured Footer */}
      <footer className="bg-surface border-t border-border-subtle mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-3">
              <Link to="/" className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center">
                  <Recycle className="w-4 h-4" />
                </span>
                <span className="font-extrabold text-base text-ink">
                  Kabad<span className="text-brand-600">Uncle</span>
                </span>
              </Link>
              <p className="text-sm text-ink-muted leading-relaxed">
                Transparent doorstep scrap collection for homes and small businesses in Guwahati and
                Patna.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-medium text-ink-secondary">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface-muted border border-border-subtle">
                  <Scale className="w-3 h-3 text-brand-600" /> Digital Scale
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface-muted border border-border-subtle">
                  <Zap className="w-3 h-3 text-brand-600" /> Instant UPI
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface-muted border border-border-subtle">
                  <ShieldCheck className="w-3 h-3 text-brand-600" /> Verified Staff
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink mb-3">
                Quick Links
              </h3>
              <ul className="space-y-2 text-sm text-ink-muted">
                <li>
                  <Link to="/rates" className="hover:text-brand-600 transition-colors">
                    Live Scrap Rate Card
                  </Link>
                </li>
                <li>
                  <Link to="/book" className="hover:text-brand-600 transition-colors">
                    Book Doorstep Pickup
                  </Link>
                </li>
                <li>
                  <a href={sectionLink('#how-it-works')} className="hover:text-brand-600 transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href={sectionLink('#faq')} className="hover:text-brand-600 transition-colors">
                    Frequently Asked Questions
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink mb-3">
                Pilot Service Zones
              </h3>
              <ul className="space-y-2 text-sm text-ink-muted">
                <li>
                  <Link to="/scrap-pickup-bharalumukh" className="hover:text-brand-600 transition-colors">
                    Bharalumukh, Guwahati (781009)
                  </Link>
                </li>
                <li>
                  <Link to="/scrap-pickup-kumarpara" className="hover:text-brand-600 transition-colors">
                    Kumarpara, Guwahati (781001)
                  </Link>
                </li>
                <li>
                  <Link to="/scrap-pickup-patna" className="hover:text-brand-600 transition-colors">
                    Patna Pilot Zone (800001 / 002 / 013)
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink mb-3">
                Account & Portals
              </h3>
              <ul className="space-y-2 text-sm text-ink-muted">
                <li>
                  <Link to="/dashboard" className="hover:text-brand-600 transition-colors">
                    Customer Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/partner" className="hover:text-brand-600 transition-colors">
                    Pickup Partner Portal
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-brand-600 transition-colors">
                    Sign In with OTP / Google
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
            <p>© {new Date().getFullYear()} KabadUncle. Serving Guwahati & Patna.</p>
            <p>Locked rate cards • Calibrated digital weighing • Digital receipts</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
