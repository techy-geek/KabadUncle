import { useEffect, useState } from 'react';
import {
  X,
  Printer,
  BadgeCheck,
  AlertCircle,
  Loader2,
  Calendar,
  MapPin,
  Receipt,
  Recycle,
} from 'lucide-react';
import { fetchBookingReceipt } from '../../lib/api';

export default function ReceiptModal({ booking, userName, onClose }) {
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!booking?.id) return;
    let active = true;
    setLoading(true);
    setError('');
    setReceipt(null);

    fetchBookingReceipt(booking.id)
      .then((data) => {
        if (active) setReceipt(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              'Receipt is only available for Admin-verified completed bookings.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [booking?.id]);

  if (!booking) return null;

  const items = receipt?.actualItems || receipt?.items || booking.actualItems || [];
  const gross = receipt?.grossAmount ?? booking.grossAmount ?? 0;
  const deductions = receipt?.totalDeductions ?? 0;
  const doorstepFee = receipt?.doorstepFeeApplied ?? receipt?.doorstepFee ?? 0;
  const net = receipt?.netAmount ?? booking.netAmount ?? booking.finalPayout ?? 0;
  const paymentMode = receipt?.paymentMode || booking.paymentMode || '—';
  const paymentRefId = receipt?.paymentRefId || booking.paymentRefId || '—';
  const scalePhoto = receipt?.scaleProofPhoto || booking.scaleProofPhoto || '';
  const code = receipt?.bookingCode || booking.bookingCode || booking.id;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
      <div className="bg-surface border border-border-subtle rounded-3xl w-full max-w-lg p-6 sm:p-7 shadow-2xl space-y-5 my-8 print:shadow-none print:border-0 print:my-0">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
              <Recycle className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-brand-600" />
                <h2 className="text-lg font-extrabold text-ink tracking-tight">
                  KabadUncle Digital Receipt
                </h2>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Code: <span className="font-mono font-bold text-ink">{code}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer print:hidden"
            aria-label="Close receipt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-ink-muted flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Loading verified receipt...
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-status-cancelled flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Verified Banner */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-brand-50 border border-brand-200">
              <span className="inline-flex items-center gap-1.5 font-bold text-brand-800">
                <BadgeCheck className="w-4 h-4 text-brand-600" /> Admin-Verified Completed Pickup
              </span>
              <span className="text-brand-700 font-semibold">
                {receipt?.completedAt
                  ? new Date(receipt.completedAt).toLocaleDateString('en-IN')
                  : booking.date}
              </span>
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-surface-muted border border-border-subtle">
              <div>
                <p className="text-ink-muted text-[11px] uppercase tracking-wider font-semibold">
                  Customer
                </p>
                <p className="font-bold text-ink mt-0.5">
                  {receipt?.customerName || booking.customerName || userName || 'Customer'}
                </p>
              </div>
              <div>
                <p className="text-ink-muted text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Pickup Slot
                </p>
                <p className="font-semibold text-ink mt-0.5">
                  {booking.date} • {booking.slot}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-ink-muted text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Address
                </p>
                <p className="font-medium text-ink mt-0.5">
                  {receipt?.address || booking.address}
                </p>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="border border-border-subtle rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-surface-muted text-[10px] font-bold text-ink-muted uppercase tracking-wider border-b border-border-subtle">
                  <tr>
                    <th className="px-3.5 py-2.5">Item</th>
                    <th className="px-3.5 py-2.5 text-right">Qty</th>
                    <th className="px-3.5 py-2.5 text-right">Rate</th>
                    <th className="px-3.5 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {items.map((item, idx) => {
                    const name =
                      item.itemName?.en ||
                      item.itemName ||
                      item.name ||
                      item.rateCardId?.itemName?.en ||
                      `Item #${idx + 1}`;
                    const unit = item.unit || item.rateCardId?.unit || 'kg';
                    const qty = Number(item.quantity ?? item.weight ?? 0);
                    const rate = Number(
                      item.lockedPrice ?? item.unitPrice ?? item.rate ?? item.rateCardId?.fixedPrice ?? 0
                    );
                    const ded = Number(item.deductionAmount || 0);
                    const lineTotal = item.lineTotal ?? Number((qty * rate - ded).toFixed(2));

                    return (
                      <tr key={idx}>
                        <td className="px-3.5 py-2.5 font-semibold text-ink">
                          {name}
                          {ded > 0 && (
                            <p className="text-[10px] font-medium text-status-cancelled mt-0.5">
                              Deduction: -₹{ded}
                              {item.deductionReason ? ` (${item.deductionReason})` : ''}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-ink-muted tabular-nums">
                          {qty} {unit}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-ink-muted tabular-nums">
                          ₹{rate}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-bold text-ink tabular-nums">
                          ₹{lineTotal}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="p-4 rounded-xl bg-surface-muted border border-border-subtle space-y-2">
              <div className="flex justify-between">
                <span className="text-ink-muted">Gross Scrap Value</span>
                <span className="font-semibold text-ink tabular-nums">₹{gross}</span>
              </div>
              {deductions > 0 && (
                <div className="flex justify-between">
                  <span className="text-ink-muted">Total Deductions</span>
                  <span className="font-semibold text-status-cancelled tabular-nums">
                    -₹{deductions}
                  </span>
                </div>
              )}
              {doorstepFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-ink-muted">Doorstep Convenience Fee</span>
                  <span className="font-semibold text-ink tabular-nums">-₹{doorstepFee}</span>
                </div>
              )}
              <div className="pt-2.5 border-t border-border-subtle flex justify-between items-baseline">
                <span className="text-sm font-bold text-ink">Net Settled Amount</span>
                <span
                  className={`text-lg font-extrabold tabular-nums ${
                    net < 0 ? 'text-amber-700' : 'text-brand-700'
                  }`}
                >
                  {net < 0 ? `-₹${Math.abs(net)} (AdminQR)` : `₹${net}`}
                </span>
              </div>
            </div>

            {/* Payment & Scale Proof */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border-subtle">
              <div className="space-y-1">
                <p className="text-ink-muted">
                  Payment Mode: <strong className="text-ink">{paymentMode}</strong>
                </p>
                <p className="text-ink-muted">
                  Reference / UTR: <strong className="font-mono text-ink">{paymentRefId}</strong>
                </p>
              </div>
              {scalePhoto && (
                <a
                  href={scalePhoto}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 shrink-0 group"
                >
                  <img
                    src={scalePhoto}
                    alt="Digital scale proof"
                    className="w-16 h-16 object-cover rounded-xl border border-border-subtle"
                  />
                  <span className="text-[11px] font-semibold text-brand-700 group-hover:underline print:hidden">
                    Scale Proof
                  </span>
                </a>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-btn border border-border-strong text-xs font-semibold text-ink hover:bg-surface-muted cursor-pointer"
          >
            Close
          </button>
          {!loading && !error && (
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
