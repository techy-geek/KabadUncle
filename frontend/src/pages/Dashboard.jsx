import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, MapPin, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const newBookingId = location.state?.newBookingId;

  const [bookings, setBookings] = useState(() => {
    const saved = JSON.parse(localStorage.getItem('scrap_bookings') || '[]');
    return saved;
  });

  const handleCancel = (id) => {
    const updated = bookings.map((b) => (b.id === id ? { ...b, status: 'Cancelled' } : b));
    setBookings(updated);
    localStorage.setItem('scrap_bookings', JSON.stringify(updated));
  };

  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const completedCount = bookings.filter((b) => b.status === 'Completed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Welcome, {user?.name || 'Customer'}</h1>
          <p className="text-sm text-ink-muted">Track your scheduled pickups and past receipts.</p>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> New Pickup
        </Link>
      </div>

      {/* Confirmation Banner */}
      {newBookingId && (
        <div className="p-4 rounded-card bg-brand-50 border border-brand-100 flex items-center gap-2.5 text-sm text-brand-700">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>
            Pickup <strong>{newBookingId}</strong> confirmed! A partner will be assigned shortly.
          </span>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Total Bookings</p>
          <p className="mt-1 text-2xl font-bold text-ink">{bookings.length}</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Active / Pending</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{pendingCount}</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Completed Pickups</p>
          <p className="mt-1 text-2xl font-bold text-ink">{completedCount}</p>
        </div>
      </div>

      {/* Bookings List */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Your Pickups</h2>

        {bookings.length === 0 ? (
          <div className="bg-surface border border-border-subtle rounded-card p-8 text-center">
            <p className="text-sm text-ink-muted">You haven&apos;t scheduled any pickups yet.</p>
            <Link
              to="/book"
              className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline"
            >
              Schedule your first doorstep pickup →
            </Link>
          </div>
        ) : (
          bookings.map((b) => (
            <div
              key={b.id}
              className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-ink">{b.id}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      b.status === 'Cancelled'
                        ? 'bg-red-50 text-status-cancelled border border-red-200'
                        : 'bg-brand-50 text-brand-700 border border-brand-100'
                    }`}
                  >
                    {b.status}
                  </span>
                </div>

                <p className="text-xs text-ink-muted flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-brand-600" />
                  {b.date} • {b.slot}
                </p>
                <p className="text-xs text-ink-muted flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-600" />
                  {b.zone}, {b.city} — {b.address}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {b.categories.map((cat) => (
                    <span
                      key={cat}
                      className="px-2 py-0.5 rounded-btn bg-surface-muted border border-border-subtle text-[11px] text-ink"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>

              {b.status === 'Pending' && (
                <button
                  onClick={() => handleCancel(b.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn border border-red-200 text-xs font-medium text-status-cancelled hover:bg-red-50 transition-colors self-start sm:self-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}