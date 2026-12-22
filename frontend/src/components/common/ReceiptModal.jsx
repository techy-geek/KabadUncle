import { X, Printer, CheckCircle2, Recycle } from 'lucide-react';

export default function ReceiptModal({ booking, userName, onClose }) {
  if (!booking) return null;

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=640,height=780');
    if (!win) {
      window.print();
      return;
    }

    const completedDate = booking.completedAt
      ? new Date(booking.completedAt).toLocaleString('en-IN')
      : booking.date;

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Receipt - ${booking.id}</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 32px; color: #111827; max-width: 520px; margin: 0 auto; }
            .header { border-bottom: 2px solid #059669; padding-bottom: 12px; margin-bottom: 20px; }
            .brand { font-size: 20px; font-weight: 700; color: #047857; margin: 0; }
            .sub { font-size: 12px; color: #6b7280; margin: 4px 0 0; }
            .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
            .label { color: #6b7280; }
            .value { font-weight: 600; text-align: right; }
            .total { display: flex; justify-content: space-between; margin-top: 16px; padding: 14px; background: #ecfdf5; border-radius: 8px; font-size: 18px; font-weight: 700; color: #047857; }
            .footer { margin-top: 28px; font-size: 11px; color: #6b7280; text-align: center; }
          </style>
        </head>
        <body>
          <div class="header">
            <p class="brand">Scrapwale Bhaiya</p>
            <p class="sub">Official Digital Pickup Receipt • Calibrated Weighing</p>
          </div>
          <div class="row"><span class="label">Receipt / Order ID</span><span class="value">${booking.id}</span></div>
          <div class="row"><span class="label">Customer</span><span class="value">${userName || 'Customer'}</span></div>
          <div class="row"><span class="label">Completed On</span><span class="value">${completedDate}</span></div>
          <div class="row"><span class="label">Location</span><span class="value">${booking.zone}, ${booking.city}</span></div>
          <div class="row"><span class="label">Categories</span><span class="value">${booking.categories.join(', ')}</span></div>
          <div class="row"><span class="label">Measured Weight</span><span class="value">${booking.measuredWeight || 0} kg</span></div>
          <div class="row"><span class="label">Partner</span><span class="value">${booking.partnerName || 'Verified Partner'}</span></div>
          <div class="total"><span>Total Paid (UPI / Cash)</span><span>₹${booking.finalPayout || 0}</span></div>
          <p class="footer">Thank you for recycling responsibly with Scrapwale Bhaiya.</p>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-surface border border-border-subtle rounded-card w-full max-w-md shadow-lg overflow-hidden">
        <div className="p-5 border-b border-border-subtle flex items-center justify-between bg-brand-50">
          <div className="flex items-center gap-2">
            <Recycle className="w-5 h-5 text-brand-600" />
            <div>
              <h2 className="text-base font-bold text-ink">Digital Pickup Receipt</h2>
              <p className="text-xs text-brand-700 font-medium">{booking.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-btn text-ink-muted hover:bg-surface cursor-pointer"
            aria-label="Close receipt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 border border-brand-100 px-3 py-1.5 rounded-btn w-fit">
            <CheckCircle2 className="w-4 h-4" /> Paid & Verified
          </div>

          <div className="divide-y divide-border-subtle text-xs">
            <div className="py-2 flex justify-between gap-4">
              <span className="text-ink-muted">Customer</span>
              <span className="font-medium text-ink">{userName || 'Customer'}</span>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <span className="text-ink-muted">Pickup Date</span>
              <span className="font-medium text-ink">
                {booking.date} ({booking.slot})
              </span>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <span className="text-ink-muted">Location</span>
              <span className="font-medium text-ink text-right">
                {booking.zone}, {booking.city}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <span className="text-ink-muted">Categories</span>
              <span className="font-medium text-ink text-right">
                {booking.categories.join(', ')}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <span className="text-ink-muted">Measured Weight</span>
              <span className="font-semibold text-ink">{booking.measuredWeight || 0} kg</span>
            </div>
          </div>

          <div className="p-3.5 rounded-btn bg-brand-50 border border-brand-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-brand-700">Total Payout</span>
            <span className="text-xl font-bold text-brand-700">₹{booking.finalPayout || 0}</span>
          </div>
        </div>

        <div className="p-4 border-t border-border-subtle flex items-center justify-end gap-2 bg-surface-muted">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-btn border border-border-subtle bg-surface text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}