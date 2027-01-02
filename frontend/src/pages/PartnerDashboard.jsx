import { useEffect, useState } from 'react';
import {
  MapPin,
  Calendar,
  Scale,
  CheckCircle2,
  Camera,
  X,
  AlertCircle,
  Phone,
  QrCode,
  IndianRupee,
  ImagePlus,
} from 'lucide-react';
import { fetchPartnerPickups, submitPartnerPickup } from '../lib/api';

export default function PartnerDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Day 11: Settlement & Admin QR modal state after submission
  const [settlementResult, setSettlementResult] = useState(null);

  // { [bookingId]: { items: { [rateCardId]: { quantity, deductionAmount, deductionReason } }, scaleFile, scalePreview, deductionFiles: [{ file, preview }] } }
  const [forms, setForms] = useState({});

  useEffect(() => {
    let active = true;
    fetchPartnerPickups()
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setBookings(list);

        const initialForms = {};
        list.forEach((job) => {
          const itemMap = {};
          (job.estimatedItems || []).forEach((item) => {
            const rcId =
              typeof item.rateCardId === 'object' ? item.rateCardId?._id : item.rateCardId;
            if (rcId) {
              itemMap[rcId] = {
                quantity: item.quantity ?? item.weight ?? '',
                deductionAmount: '',
                deductionReason: '',
              };
            }
          });
          initialForms[job.id] = {
            items: itemMap,
            scaleFile: null,
            scalePreview: '',
            deductionFiles: [],
          };
        });
        setForms(initialForms);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            text: err.response?.data?.message || err.message || 'Failed to load partner pickups.',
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

  const activeJobs = bookings.filter((b) => b.status === 'Assigned' || b.status === 'Confirmed');
  const submittedJobs = bookings.filter(
    (b) => b.status === 'Picked Up' || b.status === 'Completed'
  );

  const updateItemField = (bookingId, rateCardId, field, value) => {
    setForms((prev) => ({
      ...prev,
      [bookingId]: {
        ...prev[bookingId],
        items: {
          ...(prev[bookingId]?.items || {}),
          [rateCardId]: {
            ...(prev[bookingId]?.items?.[rateCardId] || {
              quantity: '',
              deductionAmount: '',
              deductionReason: '',
            }),
            [field]: value,
          },
        },
      },
    }));
  };

  const handleScalePhotoChange = (bookingId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Scale-proof photo must be under 5 MB.' });
      return;
    }
    const preview = URL.createObjectURL(file);
    setForms((prev) => {
      if (prev[bookingId]?.scalePreview) URL.revokeObjectURL(prev[bookingId].scalePreview);
      return {
        ...prev,
        [bookingId]: { ...prev[bookingId], scaleFile: file, scalePreview: preview },
      };
    });
    e.target.value = '';
  };

  const removeScalePhoto = (bookingId) => {
    setForms((prev) => {
      if (prev[bookingId]?.scalePreview) URL.revokeObjectURL(prev[bookingId].scalePreview);
      return {
        ...prev,
        [bookingId]: { ...prev[bookingId], scaleFile: null, scalePreview: '' },
      };
    });
  };

  const handleDeductionPhotosAdd = (bookingId, e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const added = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setFeedback({ type: 'error', text: `"${file.name}" exceeds 5 MB.` });
        e.target.value = '';
        return;
      }
      added.push({ file, preview: URL.createObjectURL(file) });
    }

    setForms((prev) => ({
      ...prev,
      [bookingId]: {
        ...prev[bookingId],
        deductionFiles: [...(prev[bookingId]?.deductionFiles || []), ...added].slice(0, 5),
      },
    }));
    e.target.value = '';
  };

  const removeDeductionPhoto = (bookingId, idx) => {
    setForms((prev) => {
      const target = prev[bookingId]?.deductionFiles?.[idx];
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return {
        ...prev,
        [bookingId]: {
          ...prev[bookingId],
          deductionFiles: (prev[bookingId]?.deductionFiles || []).filter((_, i) => i !== idx),
        },
      };
    });
  };

  const handleSubmitPickup = async (job) => {
    setFeedback(null);
    const form = forms[job.id] || { items: {}, scaleFile: null, deductionFiles: [] };

    if (!form.scaleFile) {
      setFeedback({
        type: 'error',
        text: `Mandatory scale-reading proof photo is required for ${job.id}.`,
      });
      return;
    }

    const actualItems = Object.entries(form.items || {})
      .map(([rateCardId, val]) => {
        const entry = {
          rateCardId,
          quantity: Number(val.quantity) || 0,
        };
        const dedAmt = Number(val.deductionAmount) || 0;
        if (dedAmt > 0) {
          entry.deductionAmount = dedAmt;
          if (val.deductionReason?.trim()) {
            entry.deductionReason = val.deductionReason.trim();
          }
        }
        return entry;
      })
      .filter((i) => i.quantity > 0);

    if (actualItems.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Enter a measured weight/quantity greater than 0 for at least one item.',
      });
      return;
    }

    const hasDeductions = actualItems.some((i) => (i.deductionAmount || 0) > 0);
    if (hasDeductions && (form.deductionFiles?.length || 0) === 0) {
      setFeedback({
        type: 'error',
        text: 'At least one deduction proof photo is required when a deduction amount is entered.',
      });
      return;
    }

    setSubmittingId(job.id);
    try {
      const result = await submitPartnerPickup(job.id, {
        actualItems,
        scaleProofPhoto: form.scaleFile,
        deductionPhotos: (form.deductionFiles || []).map((d) => d.file),
      });

      const updatedBooking = result.booking;
      setBookings((prev) =>
        prev.map((b) =>
          b.id === job.id ? updatedBooking || { ...b, status: 'Picked Up', actualItems } : b
        )
      );

      setSettlementResult({
        bookingId: job.id,
        booking: updatedBooking,
        settlement: result.settlement,
        adminQRCode: result.adminQRCode,
      });

      setFeedback({
        type: 'success',
        text: `Pickup ${job.id} submitted successfully! Review the settlement summary.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to submit pickup.',
      });
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Field Operations
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-0.5">
            Partner Pickup Queue
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Enter measured weights, upload mandatory scale proof (and deduction photos if
            applicable), and settle transparently.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800 self-start sm:self-auto">
          Doorstep Fee: ₹50 below ₹150 order value
        </span>
      </div>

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

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Assigned Pickups
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-brand-600 tabular-nums">
            {activeJobs.length}
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Picked Up / Completed
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-ink tabular-nums">
            {submittedJobs.length}
          </p>
        </div>
      </div>

      {/* Assigned Jobs */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-ink">Assigned Jobs</h2>

        {loading ? (
          <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
            Loading assigned jobs...
          </div>
        ) : activeJobs.length === 0 ? (
          <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
            No assigned pickups right now.
          </div>
        ) : (
          activeJobs.map((job) => {
            const form = forms[job.id] || {
              items: {},
              scalePreview: '',
              deductionFiles: [],
            };
            const estItems = job.estimatedItems || [];
            const requiresDeductionPhoto = Object.values(form.items || {}).some(
              (v) => Number(v.deductionAmount) > 0
            );

            return (
              <div
                key={job.id}
                className="bg-surface border border-border-subtle rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 hover:border-brand-200 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-ink">{job.id}</span>
                      {job.customerName && (
                        <span className="text-xs font-medium text-ink">• {job.customerName}</span>
                      )}
                    </div>
                    {job.customerPhone && (
                      <p className="text-xs text-ink-muted flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-brand-600" /> {job.customerPhone}
                      </p>
                    )}
                    <p className="text-xs text-ink-muted flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-brand-600" />
                      {job.date} • {job.slot}
                    </p>
                    <p className="text-xs text-ink-muted flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-600" />
                      {job.zone ? `${job.zone}, ` : ''}
                      {job.pincode ? `(${job.pincode}) — ` : ''}
                      {job.address}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 text-brand-700 border border-brand-100">
                    {job.status}
                  </span>
                </div>

                {/* Per-Item Weights, Deduction Amount & Deduction Reason */}
                <div className="pt-3 border-t border-border-subtle space-y-2.5">
                  <p className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-brand-600" /> Measured Quantities &
                    Deductions
                  </p>

                  {estItems.length === 0 ? (
                    <p className="text-xs text-ink-muted">No estimated items attached to this job.</p>
                  ) : (
                    estItems.map((item, idx) => {
                      const rcObj = typeof item.rateCardId === 'object' ? item.rateCardId : null;
                      const rcId = rcObj?._id || item.rateCardId || String(idx);
                      const label =
                        rcObj?.itemName?.en ||
                        rcObj?.name ||
                        item.itemName?.en ||
                        item.itemName ||
                        item.name ||
                        `Item #${idx + 1}`;
                      const unit = rcObj?.unit || item.unit || 'kg';
                      const entry = form.items?.[rcId] || {
                        quantity: '',
                        deductionAmount: '',
                        deductionReason: '',
                      };

                      return (
                        <div
                          key={rcId}
                          className="p-3 rounded-btn bg-surface-muted border border-border-subtle grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center"
                        >
                          <div>
                            <p className="text-xs font-semibold text-ink">{label}</p>
                            <p className="text-[11px] text-ink-muted">
                              Est: {item.quantity ?? item.weight ?? 0} {unit}
                            </p>
                          </div>

                          <label className="text-[11px] text-ink-muted">
                            Actual ({unit}) *
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              value={entry.quantity}
                              onChange={(e) =>
                                updateItemField(job.id, rcId, 'quantity', e.target.value)
                              }
                              className="mt-1 w-full px-2.5 py-1.5 text-xs bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500 text-ink"
                            />
                          </label>

                          <label className="text-[11px] text-ink-muted">
                            Deduction (₹)
                            <input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="0"
                              value={entry.deductionAmount}
                              onChange={(e) =>
                                updateItemField(job.id, rcId, 'deductionAmount', e.target.value)
                              }
                              className="mt-1 w-full px-2.5 py-1.5 text-xs bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500 text-ink"
                            />
                          </label>

                          <label className="text-[11px] text-ink-muted">
                            Reason (if deducted)
                            <input
                              type="text"
                              placeholder="e.g. Wet paper / Rust"
                              value={entry.deductionReason}
                              onChange={(e) =>
                                updateItemField(job.id, rcId, 'deductionReason', e.target.value)
                              }
                              className="mt-1 w-full px-2.5 py-1.5 text-xs bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500 text-ink"
                            />
                          </label>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Conditional Deduction Photos (Required when deductionAmount > 0) */}
                {requiresDeductionPhoto && (
                  <div className="p-3 rounded-btn bg-amber-50/70 border border-amber-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-amber-800">
                        Deduction Proof Photos * (required for wet/damaged deductions)
                      </span>
                      <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-btn bg-surface border border-amber-300 text-amber-800 text-xs font-medium cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5" /> Add Photo
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          capture="environment"
                          onChange={(e) => handleDeductionPhotosAdd(job.id, e)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {form.deductionFiles?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {form.deductionFiles.map((d, idx) => (
                          <div key={idx} className="relative">
                            <img
                              src={d.preview}
                              alt={`Deduction proof ${idx + 1}`}
                              className="w-12 h-12 object-cover rounded-btn border border-amber-300"
                            />
                            <button
                              type="button"
                              onClick={() => removeDeductionPhoto(job.id, idx)}
                              className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-red-600 text-white cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Mandatory Scale-Proof Photo + Submit */}
                <div className="pt-3 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn bg-surface-muted border border-border-subtle text-xs font-medium text-ink hover:border-brand-500 cursor-pointer">
                      <Camera className="w-4 h-4 text-brand-600" />
                      {form.scalePreview ? 'Change Scale Photo' : 'Upload Scale Proof *'}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => handleScalePhotoChange(job.id, e)}
                        className="hidden"
                      />
                    </label>

                    {form.scalePreview && (
                      <div className="relative inline-block">
                        <img
                          src={form.scalePreview}
                          alt="Scale proof preview"
                          className="w-12 h-12 object-cover rounded-btn border border-border-subtle"
                        />
                        <button
                          type="button"
                          onClick={() => removeScalePhoto(job.id)}
                          className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-red-600 text-white cursor-pointer"
                          aria-label="Remove scale photo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleSubmitPickup(job)}
                    disabled={submittingId === job.id}
                    className="py-2 px-4 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {submittingId === job.id ? 'Submitting...' : 'Submit Weights & Calculate'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Submitted / Completed Jobs (phone automatically masked by backend when Completed) */}
      {submittedJobs.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-ink">Picked Up & Completed</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {submittedJobs.map((job) => (
              <div
                key={job.id}
                className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm text-ink">{job.id}</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-brand-50 text-brand-700 border border-brand-100">
                      {job.status}
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {job.date} • {job.measuredWeight || 0} kg
                    {job.customerPhone ? ` • ${job.customerPhone}` : ''}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-brand-700">
                    Net: ₹{job.netAmount ?? job.finalPayout ?? 0}
                  </p>
                </div>
                {job.scaleProofPhoto && (
                  <img
                    src={job.scaleProofPhoto}
                    alt={`Scale proof for ${job.id}`}
                    className="w-14 h-14 object-cover rounded-btn border border-border-subtle shrink-0"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Day 11: Settlement & Dynamic Admin QR Modal */}
      {settlementResult && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-card w-full max-w-md p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-brand-600" />
                Settlement — {settlementResult.bookingId}
              </h3>
              <button
                onClick={() => setSettlementResult(null)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {settlementResult.settlement && (
              <div className="p-3.5 rounded-btn bg-surface-muted border border-border-subtle text-xs space-y-1.5">
                {settlementResult.settlement.grossAmount !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Gross Scrap Value</span>
                    <span className="font-medium text-ink">
                      ₹{settlementResult.settlement.grossAmount}
                    </span>
                  </div>
                )}
                {settlementResult.settlement.totalDeductions > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Deductions</span>
                    <span className="font-medium text-status-cancelled">
                      -₹{settlementResult.settlement.totalDeductions}
                    </span>
                  </div>
                )}
                {settlementResult.settlement.doorstepFee !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Doorstep Convenience Fee</span>
                    <span className="font-medium text-ink">
                      -₹{settlementResult.settlement.doorstepFee}
                    </span>
                  </div>
                )}
                <div className="pt-1.5 border-t border-border-subtle flex justify-between text-sm font-bold">
                  <span className="text-ink">Net Amount</span>
                  <span
                    className={
                      settlementResult.settlement.requiresCustomerPayment
                        ? 'text-amber-700'
                        : 'text-brand-700'
                    }
                  >
                    ₹{settlementResult.settlement.netAmount ?? settlementResult.booking?.netAmount ?? 0}
                  </span>
                </div>
              </div>
            )}

            {/* Show Admin UPI QR whenever customer must pay KabadUncle */}
            {settlementResult.settlement?.requiresCustomerPayment ? (
              <div className="p-4 rounded-card bg-amber-50 border border-amber-200 text-center space-y-3">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-800">
                  <QrCode className="w-4 h-4" /> Customer Payment Required
                </div>
                <p className="text-xs text-amber-800">
                  Scrap value is lower than the doorstep fee. Ask the customer to scan this
                  official UPI QR to settle{' '}
                  <strong>
                    ₹
                    {Math.abs(
                      Number(
                        settlementResult.settlement.customerPayableAmount ??
                          settlementResult.settlement.netAmount ??
                          0
                      )
                    )}
                  </strong>
                  .
                </p>

                {settlementResult.adminQRCode ? (
                  <div className="flex flex-col items-center gap-2">
                    {(settlementResult.adminQRCode.qrImageUrl ||
                      settlementResult.adminQRCode.imageUrl ||
                      settlementResult.adminQRCode.qrImage) && (
                      <img
                        src={
                          settlementResult.adminQRCode.qrImageUrl ||
                          settlementResult.adminQRCode.imageUrl ||
                          settlementResult.adminQRCode.qrImage
                        }
                        alt="Admin Settlement UPI QR"
                        className="w-44 h-44 object-contain bg-white p-2 rounded-btn border border-amber-300"
                      />
                    )}
                    <p className="text-xs font-semibold text-ink">
                      {settlementResult.adminQRCode.label || 'KabadUncle Official UPI'}
                    </p>
                    <p className="text-xs font-mono text-ink-muted">
                      {settlementResult.adminQRCode.upiId}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-status-cancelled">
                    No active Admin UPI QR found. Collect cash and notify Admin.
                  </p>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-btn bg-brand-50 border border-brand-100 text-xs text-brand-700">
                Pay the customer{' '}
                <strong>
                  ₹{settlementResult.settlement?.netAmount ?? settlementResult.booking?.netAmount ?? 0}
                </strong>{' '}
                via Cash or UPI. Admin will verify and finalize the receipt.
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={() => setSettlementResult(null)}
                className="px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}