import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { HomePage } from '../pages/public/HomePage';
import { RateCardPage } from '../pages/public/RateCardPage';
import { LocalityLandingPage } from '../pages/public/LocalityLandingPage';
import { LoginPage } from '../pages/public/LoginPage';
import { BookPickupPage } from '../pages/customer/BookPickupPage';
import { CustomerDashboardPage } from '../pages/customer/CustomerDashboardPage';
import { PartnerDashboardPage } from '../pages/partner/PartnerDashboardPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/rates" element={<RateCardPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/scrap-buyer-bharalumukh-guwahati"
        element={<LocalityLandingPage locality="Bharalumukh" city="Guwahati" activeDays="Monday–Thursday" />}
      />
      <Route
        path="/scrap-buyer-kumarpara"
        element={<LocalityLandingPage locality="Kumarpara" city="Guwahati" activeDays="Friday–Saturday" />}
      />
      <Route
        path="/scrap-buyer-patna"
        element={<LocalityLandingPage locality="Patna Pilot Zone" city="Patna" activeDays="Monday–Saturday" />}
      />

      <Route path="/book" element={<BookPickupPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['customer']}>
            <CustomerDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/partner"
        element={
          <ProtectedRoute allowedRoles={['partner']}>
            <PartnerDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
