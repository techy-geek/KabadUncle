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
} from 'lucide-react';
import { fetchPartnerPickups, submitPartnerPickup } from '../lib/api';

export default function PartnerDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // { [bookingId]: { items: { [rateCardId]: { quantity, deduction } }, photoFile, photoPreview } }
  const [forms, setForms] = useState({});

  useEffect(() => {
    let active = true;
    fetchPartnerPickups()
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setBookings(list);

        // Pre-fill actual item weights from estimatedItems
        const initialForms = {};
        list.forEach((job) => {
          const itemMap = {};
          (job.estimatedItems || []).forEach((item) => {
            const rcId =
              typeof item.rateCardId === 'object' ? item.rateCardId?._id : item.rateCardId;
            if (rcId) {
              itemMap[rcId] = {
                quantity: item.quantity ?? item.weight ?? '',
                deduction: 0,
              };
            }
          });
          initialForms[job.id] = { items: itemMap, photoFile: null, photoPreview: '' };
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
            ...(prev[bookingId]?.items?.[rateCardId] || { quantity: '', deduction: 0 }),
            [field]: value,
          },
        },
      },
    }));
  };

  const handlePhotoChange = (bookingId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Scale-proof photo must be smaller than 5 MB.' });
      return;
    }
    const preview = URL.createObjectURL(file);
    setForms((prev) => {
      if (prev[bookingId]?.photoPreview) URL.revokeObjectURL(prev[bookingId].photoPreview);
      return {
        ...prev,
        [bookingId]: { ...prev[bookingId], photoFile: file, photoPreview: preview },
      };
    });
    e.target.value = '';
  };

  const removePhoto = (bookingId) => {
    setForms((prev) => {
      if (prev[bookingId]?.photoPreview) URL.revokeObjectURL(prev[bookingId].photoPreview);
      return {
        ...prev,
        [bookingId]: { ...prev[bookingId], photoFile: null, photoPreview: '' },
      };
    });
  };

  const handleSubmitPickup = async (job) => {
    setFeedback(null);
    const form = forms[job.id] || { items: {}, photoFile: null };

    if (!form.photoFile) {
      setFeedback({
        type: 'error',
        text: `Mandatory scale-reading proof photo is required before submitting ${job.id}.`,
      });
      return;
    }

    const actualItems = Object.entries(form.items || {})
      .map(([rateCardId, val]) => ({
        rateCardId,
        quantity: Number(val.quantity) || 0,
        deduction: Number(val.deduction) || 0,
      }))
      .filter((i) => i.quantity > 0);

    if (actualItems.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Enter a valid measured weight/quantity for at least one item.',
      });
      return;
    }

    setSubmittingId(job.id);
    try {
      const updated = await submitPartnerPickup(job.id, {
        actualItems,
        scaleProofPhoto: form.photoFile,
      });

      setBookings((prev) =>
        prev.map((b) =>
          b.id === job.id ? updated || { ...b, status: 'Picked Up', actualItems } : b
        )
      );
      setFeedback({
        type: 'success',
        text: `Pickup ${job.id} submitted with scale proof! Sent to Admin for final settlement.`,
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
      <div>
        <h1 className="text-2xl font-bold text-ink">Partner Pickup Queue</h1>
        <p className="text-sm text-ink-muted">
          Weigh each scrap category, upload mandatory scale proof, and submit for settlement.
        </p>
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
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Assigned Pickups</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{activeJobs.length}</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Picked Up / Completed</p>
          <p className="mt-1 text-2xl font-bold text-ink">{submittedJobs.length}</p>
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
            const form = forms[job.id] || { items: {}, photoPreview: '' };
            const estItems = job.estimatedItems || [];

            return (
              <div
                key={job.id}
                className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-4"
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

                {/* Per-Item Actual Weights & Deductions */}
                <div className="pt-3 border-t border-border-subtle space-y-2.5">
                  <p className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-brand-600" /> Measured Weights & Wet/Damaged
                    Deductions
                  </p>

                  {estItems.length === 0 ? (
                    <p className="text-xs text-ink-muted">No estimated items attached to this job.</p>
                  ) : (
                    estItems.map((item, idx) => {
                      const rcObj = typeof item.rateCardId === 'object' ? item.rateCardId : null;
                      const rcId = rcObj?._id || item.rateCardId || String(idx);
                      const label = rcObj?.name || item.name || `Item #${idx + 1}`;
                      const unit = rcObj?.unit || item.unit || 'kg';
                      const entry = form.items?.[rcId] || { quantity: '', deduction: 0 };

                      return (
                        <div
                          key={rcId}
                          className="p-3 rounded-btn bg-surface-muted border border-border-subtle grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center"
                        >
                          <div>
                            <p className="text-xs font-semibold text-ink">{label}</p>
                            <p className="text-[11px] text-ink-muted">
                              Est: {item.quantity ?? item.weight ?? 0} {unit}
                            </p>
                          </div>

                          <label className="text-[11px] text-ink-muted">
                            Actual ({unit})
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
                            Deduction (₹ / kg)
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              value={entry.deduction}
                              onChange={(e) =>
                                updateItemField(job.id, rcId, 'deduction', e.target.value)
                              }
                              className="mt-1 w-full px-2.5 py-1.5 text-xs bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500 text-ink"
                            />
                          </label>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Mandatory Scale-Proof Photo + Submit */}
                <div className="pt-3 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn bg-surface-muted border border-border-subtle text-xs font-medium text-ink hover:border-brand-500 cursor-pointer">
                      <Camera className="w-4 h-4 text-brand-600" />
                      {form.photoPreview ? 'Change Scale Photo' : 'Upload Scale Proof *'}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => handlePhotoChange(job.id, e)}
                        className="hidden"
                      />
                    </label>

                    {form.photoPreview && (
                      <div className="relative inline-block">
                        <img
                          src={form.photoPreview}
                          alt="Scale proof preview"
                          className="w-12 h-12 object-cover rounded-btn border border-border-subtle"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(job.id)}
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
                    {submittingId === job.id ? 'Submitting...' : 'Submit Weights & Proof'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Submitted / Completed Jobs */}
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
    </div>
  );
}