import { useEffect, useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Plus,
  Trash2,
  CheckCircle2,
  IndianRupee,
  Leaf,
  Scale,
  FileText,
  CalendarClock,
  AlertCircle,
  X,
  Eye,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchMyBookings,
  fetchMySummary,
  fetchBookingById,
  cancelBooking,
  rescheduleBooking,
  isWithinTwoHourCutoff,
} from '../lib/api';
import ReceiptModal from '../components/common/ReceiptModal';

const TIME_SLOTS = [
  '10:00 AM - 1:00 PM',
  '1:00 PM - 4:00 PM',
  '4:00 PM - 7:00 PM',
];

const MODIFIABLE_STATUSES = [
  'Pending',
  'Pending Verification',
  'Confirmed',
  'Reschedule Required',
  'Assigned',
];

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const newBookingId = location.state?.newBookingId;

  const [view, setView] = useState('active'); // 'active' | 'history'
  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState({
    activePickups: 0,
    completedPickups: 0,
    totalMoneyEarned: 0,
    totalKgRecycled: 0,
    estimatedCo2SavedKg: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  // Single-booking detail modal
  const [detailBooking, setDetailBooking] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Action feedback & modals
  const [feedback, setFeedback] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newSlot, setNewSlot] = useState(TIME_SLOTS[0]);
  const [actionLoading, setActionLoading] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      const data = await fetchMySummary();
      if (data) setSummary(data);
    } catch (err) {
      console.error('Failed to load summary:', err);
    }
  }, []);

  const loadBookings = useCallback(async (targetView) => {
    setLoading(true);
    try {
      const data = await fetchMyBookings(targetView);
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to load pickups.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadBookings(view);
  }, [view, loadBookings]);

  const handleViewDetails = async (bookingId) => {
    setFeedback(null);
    setLoadingDetail(true);
    try {
      const full = await fetchBookingById(bookingId);
      setDetailBooking(full);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Could not fetch booking details.',
      });
    } finally {
      setLoadingDetail(false);
    }
  };

  const openRescheduleModal = (booking) => {
    setFeedback(null);
    setRescheduleTarget(booking);
    setNewDate(booking.date || '');
    setNewSlot(TIME_SLOTS.includes(booking.slot) ? booking.slot : TIME_SLOTS[0]);
  };

  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      await rescheduleBooking(rescheduleTarget.id, { date: newDate, slot: newSlot });
      setFeedback({
        type: 'success',
        text: `Pickup ${rescheduleTarget.id} rescheduled to ${newDate} (${newSlot}).`,
      });
      setRescheduleTarget(null);
      await Promise.all([loadBookings(view), loadSummary()]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Could not reschedule pickup.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      await cancelBooking(cancelTarget.id);
      setFeedback({ type: 'success', text: `Pickup ${cancelTarget.id} has been cancelled.` });
      setCancelTarget(null);
      await Promise.all([loadBookings(view), loadSummary()]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Could not cancel pickup.',
      });
      setCancelTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Welcome, {user?.name || 'Customer'}</h1>
          <p className="text-sm text-ink-muted">
            Track your active pickups, history, payouts, and recycling impact.
          </p>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> New Pickup
        </Link>
      </div>

      {newBookingId && !feedback && (
        <div className="p-4 rounded-card bg-brand-50 border border-brand-100 flex items-center gap-2.5 text-sm text-brand-700">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>
            Pickup <strong>{newBookingId}</strong> confirmed! We&apos;ll verify and assign a
            partner shortly.
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-card border flex items-center justify-between gap-2 text-xs font-medium ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-status-cancelled'
              : 'bg-brand-50 border-brand-100 text-brand-700'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            {feedback.text}
          </span>
          <button onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Day 8: Server-Aggregated Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-brand-600" /> Total Money Earned
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-700">
            ₹{Number(summary.totalMoneyEarned || 0)}
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-brand-600" /> Scrap Recycled
          </p>
          <p className="mt-1 text-2xl font-bold text-ink">
            {Number(summary.totalKgRecycled || 0).toFixed(1)} kg
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted flex items-center gap-1">
            <Leaf className="w-3.5 h-3.5 text-brand-600" /> Est. CO₂ Saved
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-600">
            {Number(summary.estimatedCo2SavedKg || 0).toFixed(1)} kg
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Pickups (Active / Done)</p>
          <p className="mt-1 text-2xl font-bold text-ink">
            {summary.activePickups || 0}{' '}
            <span className="text-sm font-normal text-ink-muted">
              / {summary.completedPickups || 0}
            </span>
          </p>
        </div>
      </div>

      {/* Active / History Tabs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Your Pickups</h2>
          <div className="inline-flex p-1 rounded-btn bg-surface border border-border-subtle">
            <button
              onClick={() => setView('active')}
              className={`px-3 py-1.5 rounded-btn text-xs font-medium cursor-pointer transition-colors ${
                view === 'active'
                  ? 'bg-brand-600 text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Active ({summary.activePickups || 0})
            </button>
            <button
              onClick={() => setView('history')}
              className={`px-3 py-1.5 rounded-btn text-xs font-medium cursor-pointer transition-colors ${
                view === 'history'
                  ? 'bg-brand-600 text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              History ({summary.completedPickups || 0})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
            Loading {view} pickups...
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-surface border border-border-subtle rounded-card p-8 text-center">
            <p className="text-sm text-ink-muted">
              {view === 'active'
                ? 'You have no active pickups scheduled right now.'
                : 'No completed or cancelled pickups in your history yet.'}
            </p>
            {view === 'active' && (
              <Link
                to="/book"
                className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline"
              >
                Schedule a doorstep pickup →
              </Link>
            )}
          </div>
        ) : (
          bookings.map((b) => {
            const canModify = MODIFIABLE_STATUSES.includes(b.status);
            const lockedByCutoff = canModify && isWithinTwoHourCutoff(b.date, b.slot);

            return (
              <div
                key={b.id}
                className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-ink">{b.id}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        b.status === 'Cancelled'
                          ? 'bg-red-50 text-status-cancelled border border-red-200'
                          : b.status === 'Reschedule Required'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-brand-50 text-brand-700 border border-brand-100'
                      }`}
                    >
                      {b.status}
                    </span>
                    {(b.status === 'Completed' || b.status === 'Picked Up') && (
                      <span className="text-xs font-semibold text-brand-700">
                        ₹{b.netAmount ?? b.finalPayout ?? 0} • {b.measuredWeight || 0} kg
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-ink-muted flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-brand-600" />
                    {b.date} • {b.slot}
                  </p>
                  <p className="text-xs text-ink-muted flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-brand-600" />
                    {b.zone ? `${b.zone}, ` : ''}
                    {b.city ? `${b.city} ` : ''}
                    {b.pincode ? `(${b.pincode}) — ` : ''}
                    {b.address}
                  </p>

                  {lockedByCutoff && (
                    <p className="text-[11px] text-amber-700 font-medium pt-1">
                      Changes locked: within 2 hours of pickup slot.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                  <button
                    onClick={() => handleViewDetails(b.id)}
                    disabled={loadingDetail}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn border border-border-subtle text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-brand-600" /> Details
                  </button>

                  {b.status === 'Completed' && (
                    <button
                      onClick={() => setSelectedReceipt(b)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn bg-brand-50 border border-brand-100 text-xs font-semibold text-brand-700 hover:bg-brand-100 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> Receipt
                    </button>
                  )}

                  {canModify && (
                    <>
                      <button
                        onClick={() => openRescheduleModal(b)}
                        disabled={lockedByCutoff}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn border border-border-subtle text-xs font-medium text-ink hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5 text-brand-600" /> Reschedule
                      </button>

                      <button
                        onClick={() => setCancelTarget(b)}
                        disabled={lockedByCutoff}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn border border-red-200 text-xs font-medium text-status-cancelled hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Single Booking Detail Modal (GET /bookings/:bookingId) */}
      {detailBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-card w-full max-w-md p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Pickup {detailBooking.id}</h3>
              <button
                onClick={() => setDetailBooking(null)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Status</span>
                <span className="font-semibold text-brand-700">{detailBooking.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Date & Slot</span>
                <span className="font-medium text-ink">
                  {detailBooking.date} • {detailBooking.slot}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">Address</span>
                <span className="font-medium text-ink text-right">{detailBooking.address}</span>
              </div>
              {detailBooking.partnerName && (
                <div className="flex justify-between">
                  <span className="text-ink-muted">Assigned Partner</span>
                  <span className="font-medium text-ink">{detailBooking.partnerName}</span>
                </div>
              )}

              <div className="pt-2 border-t border-border-subtle space-y-1">
                <p className="font-semibold text-ink">Items:</p>
                {(detailBooking.actualItems?.length
                  ? detailBooking.actualItems
                  : detailBooking.estimatedItems || []
                ).map((item, idx) => (
                  <div key={idx} className="flex justify-between text-ink-muted">
                    <span>{item.name || item.rateCardId?.name || `Item #${idx + 1}`}</span>
                    <span>
                      {item.quantity ?? item.weight ?? 0} {item.unit || item.rateCardId?.unit || 'kg'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setDetailBooking(null)}
                className="px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReschedule}
            className="bg-surface border border-border-subtle rounded-card w-full max-w-md p-5 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Reschedule {rescheduleTarget.id}</h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">New Date</label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">New Time Slot</label>
                <select
                  value={newSlot}
                  onChange={(e) => setNewSlot(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {TIME_SLOTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-3.5 py-2 rounded-btn border border-border-subtle text-xs font-medium text-ink cursor-pointer"
              >
                Keep Current
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
              >
                {actionLoading ? 'Saving...' : 'Confirm Reschedule'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-card w-full max-w-sm p-5 shadow-lg space-y-4">
            <h3 className="text-base font-bold text-ink">Cancel Pickup {cancelTarget.id}?</h3>
            <p className="text-xs text-ink-muted">
              This will release your {cancelTarget.date} ({cancelTarget.slot}) slot.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setCancelTarget(null)}
                className="px-3.5 py-2 rounded-btn border border-border-subtle text-xs font-medium text-ink cursor-pointer"
              >
                Keep Pickup
              </button>
              <button
                onClick={handleConfirmCancel}
                disabled={actionLoading}
                className="px-4 py-2 rounded-btn bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
              >
                {actionLoading ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ReceiptModal
        booking={selectedReceipt}
        userName={user?.name}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}