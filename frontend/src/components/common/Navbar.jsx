import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Recycle } from 'lucide-react';
import { useCity } from '../../context/CityContext';
import { useAuth } from '../../context/AuthContext';

export function Navbar() {
  const { t, i18n } = useTranslation();
  const { city, selectCity } = useCity();
  const { user, logout } = useAuth();

  const changeLanguage = (lang) => {
    localStorage.setItem('preferredLanguage', lang);
    localStorage.setItem('lang', lang);
    i18n.changeLanguage(lang);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-emerald-700">
          <Recycle className="h-6 w-6" />
          <span>{t('brand', 'KabadUncle')}</span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-medium text-slate-700 md:flex">
          <Link to="/" className="hover:text-emerald-700">
            {t('nav.home', 'Home')}
          </Link>
          <Link to="/rates" className="hover:text-emerald-700">
            {t('nav.rateCard', t('nav.rates', 'Rate Card'))}
          </Link>
          <Link to="/book" className="hover:text-emerald-700">
            {t('nav.bookPickup', t('nav.book', 'Book Pickup'))}
          </Link>
          {user?.role === 'customer' && (
            <Link to="/dashboard" className="hover:text-emerald-700">
              {t('nav.dashboard', 'Dashboard')}
            </Link>
          )}
          {user?.role === 'partner' && (
            <Link to="/partner" className="hover:text-emerald-700">
              {t('nav.partnerPortal', 'Partner Portal')}
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin" className="hover:text-emerald-700">
              {t('nav.admin', 'Admin')}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <select
            aria-label="Select City"
            value={city}
            onChange={(e) => selectCity(e.target.value)}
            className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-medium"
          >
            <option value="Guwahati">Guwahati</option>
            <option value="Patna">Patna</option>
          </select>

          <select
            aria-label="Select Language"
            value={i18n.language}
            onChange={(e) => changeLanguage(e.target.value)}
            className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-medium"
          >
            <option value="en">EN</option>
            <option value="as">অসমীয়া</option>
            <option value="hi">हिन्दी</option>
            <option value="bn">বাংলা</option>
            <option value="bho">भोजपुरी</option>
          </select>

          {user ? (
            <button
              onClick={logout}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              {t('nav.logout', 'Logout')}
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {t('nav.login', 'Login')}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}