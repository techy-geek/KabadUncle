import { useEffect, useState } from 'react';
import {
  MapPin,
  Calendar,
  Scale,
  IndianRupee,
  CheckCircle2,
  Camera,
  X,
} from 'lucide-react';
import { fetchBookings, completeBooking } from '../lib/api';

export default function PartnerDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState(null);
  const [inputs, setInputs] = useState({}); // { [id]: { weight, payout, photo } }

  useEffect(() => {
    let active = true;
    fetchBookings()
      .then((data) => {
        if (active) setBookings(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeJobs = bookings.filter(
    (b) => b.status === 'Pending' || b.status === 'Assigned'
  );
  const completedJobs = bookings.filter((b) => b.status === 'Completed');

  const updateInput = (id, field, value) => {
    setInputs((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const handlePhotoChange = (id, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Please select a photo smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updateInput(id, 'photo', reader.result);
    reader.readAsDataURL(file);
  };

  const handleComplete = async (id) => {
    const entry = inputs[id] || {};
    const weight = parseFloat(entry.weight);
    const payout = parseFloat(entry.payout);

    if (!weight || weight <= 0 || !payout || payout <= 0) {
      alert('Enter valid measured weight (kg) and final payout (₹) before completing.');
      return;
    }

    setSubmittingId(id);
    try {
      const updated = await completeBooking(id, {
        measuredWeight: weight,
        finalPayout: payout,
        scaleProofPhoto: entry.photo || '',
      });

      setBookings((prev) =>
        prev.map((b) =>
          b.id === id
            ? updated || {
                ...b,
                status: 'Completed',
                measuredWeight: weight,
                finalPayout: payout,
                scaleProofPhoto: entry.photo || '',
                completedAt: new Date().toISOString(),
              }
            : b
        )
      );
    } catch (err) {
      alert(err.message || 'Failed to complete pickup.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Partner Pickup Queue</h1>
        <p className="text-sm text-ink-muted">
          Weigh scrap on your digital scale, snap a scale-proof photo, and close the pickup.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Active Pickups</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{activeJobs.length}</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Completed Pickups</p>
          <p className="mt-1 text-2xl font-bold text-ink">{completedJobs.length}</p>
        </div>
      </div>

      {/* Active Jobs */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-ink">Assigned & Pending Jobs</h2>

        {loading ? (
          <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
            Loading assigned jobs...
          </div>
        ) : activeJobs.length === 0 ? (
          <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
            No active pickups right now. Book a pickup from the Customer portal to test.
          </div>
        ) : (
          activeJobs.map((job) => {
            const jobInput = inputs[job.id] || {};
            return (
              <div
                key={job.id}
                className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm text-ink">{job.id}</span>
                    <p className="mt-1 text-xs text-ink-muted flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-brand-600" />
                      {job.date} • {job.slot}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-600" />
                      {job.zone}, {job.city} — {job.address}
                    </p>
                    {job.notes && (
                      <p className="mt-1 text-xs text-ink italic">Note: {job.notes}</p>
                    )}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 text-brand-700 border border-brand-100">
                    {job.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {job.categories.map((cat) => (
                    <span
                      key={cat}
                      className="px-2 py-0.5 rounded-btn bg-surface-muted border border-border-subtle text-[11px] text-ink"
                    >
                      {cat}
                    </span>
                  ))}
                </div>

                {/* Scale-Proof Photo Upload */}
                <div className="pt-3 border-t border-border-subtle space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn bg-surface-muted border border-border-subtle text-xs font-medium text-ink hover:border-brand-500 cursor-pointer transition-colors">
                      <Camera className="w-4 h-4 text-brand-600" />
                      {jobInput.photo ? 'Change Scale Photo' : 'Upload Scale-Proof Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => handlePhotoChange(job.id, e)}
                        className="hidden"
                      />
                    </label>

                    {jobInput.photo && (
                      <div className="relative inline-block">
                        <img
                          src={jobInput.photo}
                          alt="Scale proof preview"
                          className="w-14 h-14 object-cover rounded-btn border border-border-subtle"
                        />
                        <button
                          type="button"
                          onClick={() => updateInput(job.id, 'photo', '')}
                          className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-red-600 text-white cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Weight & Payout Form */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="flex items-center gap-1 text-xs font-medium text-ink mb-1">
                        <Scale className="w-3.5 h-3.5 text-brand-600" /> Total Weight (kg)
                      </label>
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        placeholder="e.g. 12.5"
                        value={jobInput.weight || ''}
                        onChange={(e) => updateInput(job.id, 'weight', e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1 text-xs font-medium text-ink mb-1">
                        <IndianRupee className="w-3.5 h-3.5 text-brand-600" /> Final Payout (₹)
                      </label>
                      <input
                        type="number"
                        min="1"
                        placeholder="e.g. 240"
                        value={jobInput.payout || ''}
                        onChange={(e) => updateInput(job.id, 'payout', e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>

                    <button
                      onClick={() => handleComplete(job.id)}
                      disabled={submittingId === job.id}
                      className="py-2 px-4 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {submittingId === job.id ? 'Saving...' : 'Mark Completed'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Recently Completed */}
      {completedJobs.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-ink">Completed Pickups</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {completedJobs.map((job) => (
              <div
                key={job.id}
                className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-sm text-ink">{job.id}</p>
                  <p className="text-xs text-ink-muted">
                    {job.zone}, {job.city} • {job.measuredWeight} kg
                  </p>
                  <p className="mt-1 text-sm font-semibold text-brand-700">₹{job.finalPayout}</p>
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