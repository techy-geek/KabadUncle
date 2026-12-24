import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchMyBookings,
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

const MODIFIABLE_STATUSES = ['Pending', 'Pending Verification', 'Confirmed', 'Assigned'];
const ACTIVE_STATUSES = ['Pending', 'Pending Verification', 'Confirmed', 'Assigned', 'Picked Up'];

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const newBookingId = location.state?.newBookingId;

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const [feedback, setFeedback] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newSlot, setNewSlot] = useState(TIME_SLOTS[0]);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetchMyBookings()
      .then((data) => {
        if (active) setBookings(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            text: err.response?.data?.message || err.message || 'Failed to load pickups.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
      const updated = await rescheduleBooking(rescheduleTarget.id, {
        date: newDate,
        slot: newSlot,
      });
      setBookings((prev) =>
        prev.map((b) =>
          b.id === rescheduleTarget.id
            ? updated || { ...b, date: newDate, slot: newSlot }
            : b
        )
      );
      setFeedback({
        type: 'success',
        text: `Pickup ${rescheduleTarget.id} rescheduled to ${newDate} (${newSlot}).`,
      });
      setRescheduleTarget(null);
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
      const updated = await cancelBooking(cancelTarget.id);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === cancelTarget.id ? updated || { ...b, status: 'Cancelled' } : b
        )
      );
      setFeedback({ type: 'success', text: `Pickup ${cancelTarget.id} has been cancelled.` });
      setCancelTarget(null);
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

  const completedBookings = bookings.filter((b) => b.status === 'Completed');
  const activeCount = bookings.filter((b) => ACTIVE_STATUSES.includes(b.status)).length;
  const totalEarnings = completedBookings.reduce(
    (sum, b) => sum + Number(b.netAmount ?? b.finalPayout ?? 0),
    0
  );
  const totalWeightKg = completedBookings.reduce(
    (sum, b) => sum + Number(b.measuredWeight || 0),
    0
  );
  const co2SavedKg = (totalWeightKg * 1.8).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Welcome, {user?.name || 'Customer'}</h1>
          <p className="text-sm text-ink-muted">
            Track your scheduled pickups, payouts, and recycling impact.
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
            Pickup <strong>{newBookingId}</strong> created! We&apos;ll verify and assign a partner
            shortly.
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

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-brand-600" /> Total Earnings
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-700">₹{totalEarnings}</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-brand-600" /> Scrap Recycled
          </p>
          <p className="mt-1 text-2xl font-bold text-ink">{totalWeightKg.toFixed(1)} kg</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted flex items-center gap-1">
            <Leaf className="w-3.5 h-3.5 text-brand-600" /> Est. CO₂ Saved
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{co2SavedKg} kg</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Active Pickups</p>
          <p className="mt-1 text-2xl font-bold text-ink">{activeCount}</p>
        </div>
      </div>

      {/* Bookings List */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Your Pickups</h2>

        {loading ? (
          <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
            Loading pickups...
          </div>
        ) : bookings.length === 0 ? (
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

                  {b.categories?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {b.categories.map((cat, i) => (
                        <span
                          key={`${cat}-${i}`}
                          className="px-2 py-0.5 rounded-btn bg-surface-muted border border-border-subtle text-[11px] text-ink"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  )}

                  {lockedByCutoff && (
                    <p className="text-[11px] text-amber-700 font-medium pt-1">
                      Changes locked: within 2 hours of pickup slot.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                  {b.status === 'Completed' && (
                    <button
                      onClick={() => setSelectedReceipt(b)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn bg-brand-50 border border-brand-100 text-xs font-semibold text-brand-700 hover:bg-brand-100 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> View Receipt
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

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReschedule}
            className="bg-surface border border-border-subtle rounded-card w-full max-w-md p-5 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">
                Reschedule {rescheduleTarget.id}
              </h3>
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
              This will release your {cancelTarget.date} ({cancelTarget.slot}) slot. You can book a
              new pickup anytime.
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