import { Filter, UserCheck } from 'lucide-react';
import { useState } from 'react';

const STATUS_FILTERS = ['All', 'Pending', 'Assigned', 'Completed', 'Cancelled'];

export default function AdminDashboard() {
  const [bookings, setBookings] = useState(() =>
    JSON.parse(localStorage.getItem('scrap_bookings') || '[]')
  );
  const [filter, setFilter] = useState('All');

  const filtered =
    filter === 'All' ? bookings : bookings.filter((b) => b.status === filter);

  const totalPayout = bookings
    .filter((b) => b.status === 'Completed')
    .reduce((sum, b) => sum + (b.finalPayout || 0), 0);

  const assignPartner = (id) => {
    const updated = bookings.map((b) =>
      b.id === id ? { ...b, status: 'Assigned', partnerName: 'Partner Bhaiya' } : b
    );
    setBookings(updated);
    localStorage.setItem('scrap_bookings', JSON.stringify(updated));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Admin Operations Panel</h1>
        <p className="text-sm text-ink-muted">
          Monitor all Guwahati & Patna pickups, assign partners, and track payouts.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Total Orders</p>
          <p className="mt-1 text-2xl font-bold text-ink">{bookings.length}</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Pending</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">
            {bookings.filter((b) => b.status === 'Pending').length}
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Completed</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">
            {bookings.filter((b) => b.status === 'Completed').length}
          </p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
          <p className="text-xs text-ink-muted">Total Payout</p>
          <p className="mt-1 text-2xl font-bold text-ink">₹{totalPayout}</p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="w-4 h-4 text-ink-muted" />
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              filter === st
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-surface text-ink-muted border-border-subtle hover:text-ink'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="bg-surface border border-border-subtle rounded-card overflow-x-auto shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-muted border-b border-border-subtle text-xs text-ink-muted uppercase">
            <tr>
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">City / Zone</th>
              <th className="px-4 py-3">Slot</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payout</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-ink-muted">
                  No orders found for this filter.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id} className="hover:bg-surface-muted/50">
                  <td className="px-4 py-3 font-semibold text-ink">{b.id}</td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {b.city} — {b.zone}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {b.date} ({b.slot})
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 text-brand-700 border border-brand-100">
                      {b.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-ink">
                    {b.finalPayout ? `₹${b.finalPayout} (${b.measuredWeight} kg)` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {b.status === 'Pending' ? (
                      <button
                        onClick={() => assignPartner(b.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Assign Partner
                      </button>
                    ) : (
                      <span className="text-xs text-ink-muted">
                        {b.partnerName || '—'}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}