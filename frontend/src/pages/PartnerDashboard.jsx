    import { useState } from 'react';
import { MapPin, Calendar, Scale, IndianRupee, CheckCircle2 } from 'lucide-react';

export default function PartnerDashboard() {
  const [bookings, setBookings] = useState(() =>
    JSON.parse(localStorage.getItem('scrap_bookings') || '[]')
  );
  const [inputs, setInputs] = useState({}); // { [bookingId]: { weight, payout } }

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

  const handleComplete = (id) => {
    const entry = inputs[id] || {};
    const weight = parseFloat(entry.weight);
    const payout = parseFloat(entry.payout);

    if (!weight || weight <= 0 || !payout || payout <= 0) {
      alert('Enter valid measured weight (kg) and final payout (₹) before completing.');
      return;
    }

    const updated = bookings.map((b) =>
      b.id === id
        ? {
            ...b,
            status: 'Completed',
            measuredWeight: weight,
            finalPayout: payout,
            completedAt: new Date().toISOString(),
          }
        : b
    );

    setBookings(updated);
    localStorage.setItem('scrap_bookings', JSON.stringify(updated));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Partner Pickup Queue</h1>
        <p className="text-sm text-ink-muted">
          Weigh scrap on your digital scale, enter the final payout, and close the pickup.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Active Pickups</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{activeJobs.length}</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Completed Today</p>
          <p className="mt-1 text-2xl font-bold text-ink">{completedJobs.length}</p>
        </div>
      </div>

      {/* Active Jobs */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-ink">Assigned & Pending Jobs</h2>

        {activeJobs.length === 0 ? (
          <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
            No active pickups right now. Book a pickup from the Customer portal to test.
          </div>
        ) : (
          activeJobs.map((job) => (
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

              {/* Weight & Payout Form */}
              <div className="pt-3 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="flex items-center gap-1 text-xs font-medium text-ink mb-1">
                    <Scale className="w-3.5 h-3.5 text-brand-600" /> Total Weight (kg)
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    placeholder="e.g. 12.5"
                    value={inputs[job.id]?.weight || ''}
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
                    value={inputs[job.id]?.payout || ''}
                    onChange={(e) => updateInput(job.id, 'payout', e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <button
                  onClick={() => handleComplete(job.id)}
                  className="py-2 px-4 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" /> Mark Completed
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}