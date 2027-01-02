import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import Login from './pages/Login';
import Home from './pages/Home';
import RateCard from './pages/RateCard';
import BookPickup from './pages/BookPickup';
import Dashboard from './pages/Dashboard';
import LocalSeoPage from './pages/LocalSeoPage';
import PartnerDashboard from './pages/PartnerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { wakeUpBackend } from './lib/api';

const CITY_STORAGE_KEY = 'kabaduncle_selected_city';
const VALID_CITIES = ['Guwahati', 'Patna'];

function getInitialCity() {
  try {
    const saved = localStorage.getItem(CITY_STORAGE_KEY);
    if (saved && VALID_CITIES.includes(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'Guwahati';
}

const Placeholder = ({ title, subtitle }) => (
  <div className="bg-surface border border-border-subtle rounded-card p-6 sm:p-8 shadow-xs">
    <h1 className="text-2xl font-bold text-ink">{title}</h1>
    <p className="mt-2 text-sm text-ink-muted">
      {subtitle || 'Route wired and role guard active.'}
    </p>
  </div>
);

export default function App() {
  const [selectedCity, setSelectedCity] = useState(getInitialCity);

  useEffect(() => {
    try {
      localStorage.setItem(CITY_STORAGE_KEY, selectedCity);
    } catch {
      // ignore storage errors
    }
  }, [selectedCity]);

  // Wake up the hosted backend silently on app mount
  useEffect(() => {
    wakeUpBackend();
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout city={selectedCity} setCity={setSelectedCity} />}>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/rates" element={<RateCard />} />
            <Route path="/login" element={<Login />} />

            {/* Customer Portal */}
            <Route
              path="/book"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <BookPickup />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            {/* Partner Mobile-Web Portal */}
            <Route
              path="/partner"
              element={
                <ProtectedRoute allowedRoles={['partner', 'admin']}>
                  <PartnerDashboard />
                </ProtectedRoute>
              }
            />

            {/* Local SEO Landing Pages */}
            <Route path="/scrap-pickup-bharalumukh" element={<LocalSeoPage locationKey="bharalumukh" />} />
            <Route path="/scrap-pickup-kumarpara" element={<LocalSeoPage locationKey="kumarpara" />} />
            <Route path="/scrap-pickup-patna" element={<LocalSeoPage locationKey="patna" />} />

            {/* Admin Operations Panel */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Placeholder title="404 – Page Not Found" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
