import { useEffect, useState } from 'react';
import {
  BarChart3,
  Scale,
  IndianRupee,
  MapPin,
  Calendar,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { fetchAdminAnalytics } from '../../lib/api';

function toEntries(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  return Object.entries(val).map(([key, value]) => ({ key, value }));
}

export default function AdminAnalyticsTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchAdminAnalytics()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || err.message || 'Failed to load analytics.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="bg-surface border border-border-subtle rounded-card p-10 text-center text-sm text-ink-muted flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Loading analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-card bg-red-50 border border-red-200 text-xs text-status-cancelled flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" /> {error}
      </div>
    );
  }

  const fin = data?.financialSummary || {};
  const statusEntries = toEntries(data?.statusCounts);
  const categoryList = toEntries(data?.kgByCategory);
  const dailyList = Array.isArray(data?.dailyPickups) ? data.dailyPickups : [];
  const zoneList = toEntries(data?.zoneDemand);

  const maxCatKg = Math.max(
    1,
    ...categoryList.map((c) => Number(c.totalKg ?? c.kg ?? c.value ?? 0))
  );
  const maxZoneCount = Math.max(
    1,
    ...zoneList.map((z) => Number(z.totalBookings ?? z.count ?? z.bookings ?? z.pickups ?? z.value ?? 0))
  );

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-brand-600" /> Total Scrap Collected
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-ink tabular-nums">
            {Number(data?.totalKgCollected || 0).toFixed(1)} kg
          </p>
        </div>

        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-brand-600" /> Gross Value
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-ink tabular-nums">
            ₹{Number(fin.totalGrossPayout ?? fin.totalGross ?? fin.grossAmount ?? 0)}
          </p>
        </div>

        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-brand-600" /> Net Payouts
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-brand-700 tabular-nums">
            ₹{Number(fin.totalNet ?? fin.netPayout ?? fin.totalNetPayout ?? fin.netAmount ?? 0)}
          </p>
        </div>

        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
            <BarChart3 className="w-3.5 h-3.5 text-brand-600" /> Fees / Deductions
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-amber-700 tabular-nums">
            ₹
            {Number(
              (fin.totalDoorstepFees ?? fin.doorstepFees ?? 0) +
                (fin.totalDeductions ?? fin.deductions ?? 0)
            )}
          </p>
        </div>
      </div>

      {/* Status Counts */}
      <div className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-ink">Order Status Breakdown</h2>
        {statusEntries.length === 0 ? (
          <p className="text-xs text-ink-muted">No status data yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {statusEntries.map((item, idx) => {
              const label = item._id || item.status || item.key || `Status ${idx + 1}`;
              const count = item.count ?? item.value ?? 0;
              return (
                <div
                  key={label}
                  className="px-3.5 py-2 rounded-btn bg-surface-muted border border-border-subtle flex items-center gap-2"
                >
                  <span className="text-xs font-medium text-ink-muted">{label}</span>
                  <span className="text-sm font-bold text-ink">{count}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Category Weight + Zone Demand */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-brand-600" /> Kg Collected by Category
          </h2>
          {categoryList.length === 0 ? (
            <p className="text-xs text-ink-muted">No category weights recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {categoryList.map((c, idx) => {
                const name = c._id || c.category || c.name || c.key || `Category ${idx + 1}`;
                const kg = Number(c.totalKg ?? c.kg ?? c.value ?? 0);
                const pct = Math.min(100, Math.round((kg / maxCatKg) * 100));
                return (
                  <div key={name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-ink">{name}</span>
                      <span className="font-semibold text-brand-700">{kg.toFixed(1)} kg</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                      <div
                        className="h-full bg-brand-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-brand-600" /> Zone Demand
          </h2>
          {zoneList.length === 0 ? (
            <p className="text-xs text-ink-muted">No zone demand data yet.</p>
          ) : (
            <div className="space-y-3">
              {zoneList.map((z, idx) => {
                const name = z.zoneName || z.name || z._id || z.key || `Zone ${idx + 1}`;
                const count = Number(z.totalBookings ?? z.count ?? z.bookings ?? z.pickups ?? z.value ?? 0);
                const pct = Math.min(100, Math.round((count / maxZoneCount) * 100));
                return (
                  <div key={name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-ink">{name}</span>
                      <span className="font-semibold text-ink">{count} pickups</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Daily Pickups Table */}
      <div className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-brand-600" /> Daily Pickups
        </h2>
        {dailyList.length === 0 ? (
          <p className="text-xs text-ink-muted">No daily pickup records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-ink-muted uppercase border-b border-border-subtle">
                <tr>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Pickups</th>
                  <th className="py-2">Weight / Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {dailyList.map((row, idx) => (
                  <tr key={row.date || row._id || idx}>
                    <td className="py-2 pr-4 font-medium text-ink">{row.date || row._id}</td>
                    <td className="py-2 pr-4 text-ink">
                      {row.totalPickups ?? row.count ?? row.pickups ?? row.bookings ?? 0}
                    </td>
                    <td className="py-2 text-ink-muted">
                      {row.totalKg !== undefined ? `${Number(row.totalKg).toFixed(1)} kg` : '—'}
                      {row.totalNet !== undefined ? ` • ₹${row.totalNet}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}