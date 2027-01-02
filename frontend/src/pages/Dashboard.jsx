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
  Clock,
  PackageCheck,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchMyBookings,
  fetchMySummary,
  fetchBookingById,
  fetchZoneAvailability,
  cancelBooking,
  rescheduleBooking,
  isWithinTwoHourCutoff,
} from '../lib/api';
import ReceiptModal from '../components/common/ReceiptModal';

const MODIFIABLE_STATUSES = [
  'Pending',
  'Pending Verification',
  'Confirmed',
  'Reschedule Required',
  'Assigned',
];

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Cancelled':
      return 'bg-red-50 text-status-cancelled border-red-200';
    case 'Reschedule Required':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Picked Up':
      return 'bg-blue-50 text-status-confirmed border-blue-200';
    case 'Completed':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    default:
      return 'bg-brand-50 text-brand-700 border-brand-200';
  }
}

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const newBookingId = location.state?.newBookingId;

  const [view, setView] = useState('active');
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

  const [detailBooking, setDetailBooking] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [feedback, setFeedback] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newSlot, setNewSlot] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState(false);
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

  // Fetch real zone timeSlots when reschedule modal opens or date changes
  useEffect(() => {
    if (!rescheduleTarget || !newDate) return;
    const zId =
      typeof rescheduleTarget.zoneId === 'object' && rescheduleTarget.zoneId !== null
        ? rescheduleTarget.zoneId._id || rescheduleTarget.zoneId.id
        : rescheduleTarget.zoneId;

    if (!zId) return;

    let active = true;
    setLoadingRescheduleSlots(true);

    fetchZoneAvailability(zId, newDate)
      .then((list) => {
        if (!active) return;
        const arr = Array.isArray(list) ? list : [];
        setRescheduleSlots(arr);
        const firstOpen = arr.find((s) => s.available !== false);
        setNewSlot(firstOpen ? firstOpen.window : arr[0]?.window || '');
      })
      .catch(() => {
        if (active) {
          const fallback = rescheduleTarget.zoneId?.timeSlots || [];
          setRescheduleSlots(fallback);
          setNewSlot(fallback[0]?.window || '');
        }
      })
      .finally(() => {
        if (active) setLoadingRescheduleSlots(false);
      });

    return () => {
      active = false;
    };
  }, [rescheduleTarget, newDate]);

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
    setNewDate(booking.date || new Date().toISOString().split('T')[0]);
    setNewSlot(booking.slot || '');
    setRescheduleSlots([]);
  };

  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget || !newSlot) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      await rescheduleBooking(rescheduleTarget.id, { date: newDate, slot: newSlot });
      setFeedback({
        type: 'success',
        text: `Pickup ${rescheduleTarget.bookingCode || rescheduleTarget.id} rescheduled to ${newDate} (${newSlot}).`,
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
      setFeedback({
        type: 'success',
        text: `Pickup ${cancelTarget.bookingCode || cancelTarget.id} has been cancelled.`,
      });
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Customer Dashboard
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-0.5">
            Welcome, {user?.name || 'Customer'}
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Track active pickups, recycling impact, UPI payouts, and verified digital receipts.
          </p>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors shadow-xs shrink-0"
        >
          <Plus className="w-4 h-4" /> New Pickup
        </Link>
      </div>

      {newBookingId && !feedback && (
        <div className="p-4 rounded-2xl bg-brand-50 border border-brand-200 flex items-center gap-2.5 text-sm text-brand-800">
          <CheckCircle2 className="w-5 h-5 text-brand-600 shrink-0" />
          <span>
            Pickup <strong>{newBookingId}</strong> confirmed! Our team will verify and assign a
            partner shortly.
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 text-xs font-semibold ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-status-cancelled'
              : 'bg-brand-50 border-brand-200 text-brand-800'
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

      {/* 5 Modern KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-brand-600" /> Active
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-ink tabular-nums">
            {summary.activePickups || 0}
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1">
            <PackageCheck className="w-3.5 h-3.5 text-brand-600" /> Completed
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-ink tabular-nums">
            {summary.completedPickups || 0}
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-brand-600" /> Total Earned
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-brand-700 tabular-nums">
            ₹{Number(summary.totalMoneyEarned || 0)}
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-brand-600" /> kg Recycled
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-ink tabular-nums">
            {Number(summary.totalKgRecycled || 0).toFixed(1)}
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-xs col-span-2 sm:col-span-1">
          <p className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1">
            <Leaf className="w-3.5 h-3.5 text-brand-600" /> CO₂ Saved
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-brand-600 tabular-nums">
            {Number(summary.estimatedCo2SavedKg || 0).toFixed(1)} kg
          </p>
        </div>
      </div>

      {/* Active / History Tabs */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Your Pickups</h2>
          <div className="inline-flex p-1 rounded-btn bg-surface border border-border-subtle">
            <button
              onClick={() => setView('active')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                view === 'active'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Active ({summary.activePickups || 0})
            </button>
            <button
              onClick={() => setView('history')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                view === 'history'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              History ({summary.completedPickups || 0})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="bg-surface border border-border-subtle rounded-2xl p-10 text-center text-sm text-ink-muted flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Loading {view} pickups...
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-surface border border-border-subtle rounded-2xl p-10 text-center space-y-2">
            <p className="text-sm text-ink-muted">
              {view === 'active'
                ? 'You have no active pickups scheduled right now.'
                : 'No completed or cancelled pickups in your history yet.'}
            </p>
            {view === 'active' && (
              <Link
                to="/book"
                className="inline-block text-sm font-semibold text-brand-700 hover:underline"
              >
                Schedule a doorstep pickup →
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => {
              const canModify = MODIFIABLE_STATUSES.includes(b.status);
              const lockedByCutoff =
                canModify &&
                b.status !== 'Reschedule Required' &&
                isWithinTwoHourCutoff(b.date, b.slot);

              return (
                <div
                  key={b.id}
                  className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs hover:border-brand-200 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sm text-ink">
                        {b.bookingCode || b.id}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadgeClass(
                          b.status
                        )}`}
                      >
                        {b.status}
                      </span>
                      {(b.status === 'Completed' || b.status === 'Picked Up') && (
                        <span className="text-xs font-bold text-brand-700">
                          ₹{b.netAmount ?? b.finalPayout ?? 0} • {b.measuredWeight || 0} kg
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-ink-muted flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                      {b.date} • {b.slot}
                    </p>
                    <p className="text-xs text-ink-muted flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                      {b.zone ? `${b.zone}, ` : ''}
                      {b.city ? `${b.city} ` : ''}
                      {b.pincode ? `(${b.pincode}) — ` : ''}
                      {b.address}
                    </p>

                    {lockedByCutoff && (
                      <p className="text-[11px] text-amber-700 font-semibold pt-0.5">
                        Changes locked: within 2 hours of pickup slot.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleViewDetails(b.id)}
                      disabled={loadingDetail}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn border border-border-subtle text-xs font-semibold text-ink hover:bg-surface-muted cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-brand-600" /> Details
                    </button>

                    {b.status === 'Completed' && (
                      <button
                        onClick={() => setSelectedReceipt(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn bg-brand-50 border border-brand-200 text-xs font-semibold text-brand-700 hover:bg-brand-100 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" /> Receipt
                      </button>
                    )}

                    {canModify && (
                      <>
                        <button
                          onClick={() => openRescheduleModal(b)}
                          disabled={lockedByCutoff}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn border border-border-subtle text-xs font-semibold text-ink hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <CalendarClock className="w-3.5 h-3.5 text-brand-600" /> Reschedule
                        </button>

                        <button
                          onClick={() => setCancelTarget(b)}
                          disabled={lockedByCutoff}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn border border-red-200 text-xs font-semibold text-status-cancelled hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {detailBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">
                Pickup {detailBooking.bookingCode || detailBooking.id}
              </h3>
              <button
                onClick={() => setDetailBooking(null)}
                className="p-1 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Status</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadgeClass(detailBooking.status)}`}>
                  {detailBooking.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Date & Slot</span>
                <span className="font-semibold text-ink">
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
                  <span className="font-semibold text-ink">{detailBooking.partnerName}</span>
                </div>
              )}

              <div className="pt-3 border-t border-border-subtle space-y-1.5">
                <p className="font-bold text-ink uppercase tracking-wider text-[10px]">Items</p>
                {(detailBooking.actualItems?.length
                  ? detailBooking.actualItems
                  : detailBooking.estimatedItems || []
                ).map((item, idx) => (
                  <div key={idx} className="flex justify-between text-ink-secondary">
                    <span>
                      {item.itemName?.en ||
                        item.itemName ||
                        item.name ||
                        `Item #${idx + 1}`}
                    </span>
                    <span className="font-semibold">
                      {item.quantity ?? item.weight ?? 0} {item.unit || 'kg'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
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

      {/* Reschedule Modal (uses real zone timeSlots from API) */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReschedule}
            className="bg-surface border border-border-subtle rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">
                Reschedule {rescheduleTarget.bookingCode || rescheduleTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="p-1 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  New Date
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-muted border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  Zone Time Slot
                </label>
                {loadingRescheduleSlots ? (
                  <p className="text-xs text-ink-muted flex items-center gap-1.5 py-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" /> Loading zone
                    slots...
                  </p>
                ) : rescheduleSlots.length === 0 ? (
                  <p className="text-xs text-status-cancelled py-2">
                    No slots available on this date for this zone. Choose another date.
                  </p>
                ) : (
                  <select
                    required
                    value={newSlot}
                    onChange={(e) => setNewSlot(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-muted border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {rescheduleSlots.map((s) => (
                      <option key={s.window} value={s.window} disabled={s.available === false}>
                        {s.window}
                        {s.available === false ? ' (Unavailable / Full)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-btn border border-border-strong text-xs font-semibold text-ink cursor-pointer"
              >
                Keep Current
              </button>
              <button
                type="submit"
                disabled={actionLoading || !newSlot || loadingRescheduleSlots}
                className="px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
              >
                {actionLoading ? 'Saving...' : 'Confirm Reschedule'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cancel Dialog */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-2xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-ink">
              Cancel Pickup {cancelTarget.bookingCode || cancelTarget.id}?
            </h3>
            <p className="text-xs text-ink-muted">
              This will release your {cancelTarget.date} ({cancelTarget.slot}) slot window.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-btn border border-border-strong text-xs font-semibold text-ink cursor-pointer"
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
