import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import Login from './pages/Login';
import Home from './pages/Home';
import RateCard from './pages/RateCard';

const Placeholder = ({ title, subtitle }) => (
  <div className="bg-surface border border-border-subtle rounded-card p-6 sm:p-8 shadow-xs">
    <h1 className="text-2xl font-bold text-ink">{title}</h1>
    <p className="mt-2 text-sm text-ink-muted">
      {subtitle || 'Route wired and role guard active.'}
    </p>
  </div>
);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public Routes — Placeholders replaced here */}
            <Route path="/" element={<Home />} />
            <Route path="/rates" element={<RateCard />} />
            <Route path="/login" element={<Login />} />

            {/* Customer Portal */}
            <Route
              path="/book"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <Placeholder title="Schedule a Pickup" subtitle="Customer booking portal shell." />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <Placeholder title="Customer Dashboard" subtitle="Past pickups, earnings & eco-impact shell." />
                </ProtectedRoute>
              }
            />

            {/* Partner Mobile-Web Portal */}
            <Route
              path="/partner"
              element={
                <ProtectedRoute allowedRoles={['partner', 'admin']}>
                  <Placeholder title="Partner Assigned Pickups" subtitle="Partner weight entry & scale-proof shell." />
                </ProtectedRoute>
              }
            />

            {/* Admin Operations Panel */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <Placeholder title="Admin Operations Panel" subtitle="Order queue, rate editor & QR manager shell." />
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