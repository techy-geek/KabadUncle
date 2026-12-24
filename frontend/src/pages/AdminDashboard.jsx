import { useEffect, useState } from 'react';
import {
  UserCheck,
  Filter,
  ClipboardList,
  Tags,
  QrCode,
  Save,
  Upload,
  CheckCircle2,
  AlertCircle,
  X,
  Power,
  BadgeCheck,
} from 'lucide-react';
import {
  fetchAdminBookings,
  assignPartner,
  completeAdminBooking,
  fetchRateCards,
  updateRateCard,
  fetchQrCodes,
  createQrCode,
  toggleQrCode,
} from '../lib/api';

const STATUS_FILTERS = [
  'All',
  'Pending Verification',
  'Confirmed',
  'Assigned',
  'Picked Up',
  'Completed',
  'Cancelled',
];
const CITIES = ['Guwahati', 'Patna'];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'rates' | 'qr'
  const [feedback, setFeedback] = useState(null);

  // Orders state
  const [bookings, setBookings] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [filter, setFilter] = useState('All');

  // Assign Partner modal state
  const [assignTarget, setAssignTarget] = useState(null);
  const [partnerIdInput, setPartnerIdInput] = useState('');

  // Complete & Verify Settlement modal state
  const [completeTarget, setCompleteTarget] = useState(null);
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [paymentRefId, setPaymentRefId] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  // Rate Editor state (individual RateCard documents)
  const [rateCity, setRateCity] = useState('Guwahati');
  const [rateCards, setRateCards] = useState([]);
  const [loadingRates, setLoadingRates] = useState(false);
  const [savingRateId, setSavingRateId] = useState(null);

  // Live QR Codes state
  const [qrCodes, setQrCodes] = useState([]);
  const [loadingQrs, setLoadingQrs] = useState(false);
  const [newQrLabel, setNewQrLabel] = useState('');
  const [newUpiId, setNewUpiId] = useState('');
  const [newQrFile, setNewQrFile] = useState(null);
  const [newQrPreview, setNewQrPreview] = useState('');
  const [uploadingQr, setUploadingQr] = useState(false);

  // Load Admin Orders
  useEffect(() => {
    let active = true;
    fetchAdminBookings()
      .then((data) => {
        if (active) setBookings(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            text: err.response?.data?.message || err.message || 'Failed to load admin bookings.',
          });
        }
      })
      .finally(() => {
        if (active) setLoadingOrders(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load Rate Cards when Rates tab or city changes
  useEffect(() => {
    if (activeTab !== 'rates') return;
    let active = true;
    setLoadingRates(true);
    fetchRateCards(rateCity)
      .then((list) => {
        if (active) setRateCards(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            text: err.response?.data?.message || err.message || 'Failed to load rate cards.',
          });
        }
      })
      .finally(() => {
        if (active) setLoadingRates(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, rateCity]);

  // Load QR Codes when QR tab opens
  useEffect(() => {
    if (activeTab !== 'qr') return;
    let active = true;
    setLoadingQrs(true);
    fetchQrCodes()
      .then((list) => {
        if (active) setQrCodes(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            text: err.response?.data?.message || err.message || 'Failed to load QR codes.',
          });
        }
      })
      .finally(() => {
        if (active) setLoadingQrs(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const filtered =
    filter === 'All' ? bookings : bookings.filter((b) => b.status === filter);

  const totalPayout = bookings
    .filter((b) => b.status === 'Completed')
    .reduce((sum, b) => sum + Number(b.netAmount ?? b.finalPayout ?? 0), 0);

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignTarget || !partnerIdInput.trim()) return;
    setModalLoading(true);
    setFeedback(null);
    try {
      const updated = await assignPartner(assignTarget.id, partnerIdInput.trim());
      setBookings((prev) =>
        prev.map((b) =>
          b.id === assignTarget.id ? updated || { ...b, status: 'Assigned' } : b
        )
      );
      setFeedback({ type: 'success', text: `Partner assigned to ${assignTarget.id}.` });
      setAssignTarget(null);
      setPartnerIdInput('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Partner assignment failed.',
      });
    } finally {
      setModalLoading(false);
    }
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!completeTarget) return;
    setModalLoading(true);
    setFeedback(null);
    try {
      const updated = await completeAdminBooking(completeTarget.id, {
        paymentMode,
        paymentRefId: paymentRefId.trim(),
      });
      setBookings((prev) =>
        prev.map((b) =>
          b.id === completeTarget.id ? updated || { ...b, status: 'Completed' } : b
        )
      );
      setFeedback({
        type: 'success',
        text: `Booking ${completeTarget.id} verified and marked Completed.`,
      });
      setCompleteTarget(null);
      setPaymentRefId('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Completion failed.',
      });
    } finally {
      setModalLoading(false);
    }
  };

  const handleRateFieldChange = (rateId, field, value) => {
    setRateCards((prev) =>
      prev.map((card) =>
        (card._id || card.id) === rateId ? { ...card, [field]: value } : card
      )
    );
  };

  const handleSaveSingleRate = async (card) => {
    const rateId = card._id || card.id;
    setSavingRateId(rateId);
    setFeedback(null);
    try {
      const payload = {
        price: Number(card.price ?? card.pricePerUnit ?? 0),
        outOfService: Boolean(card.outOfService),
      };
      if (card.workingPrice !== undefined) payload.workingPrice = Number(card.workingPrice);
      if (card.nonWorkingPrice !== undefined) payload.nonWorkingPrice = Number(card.nonWorkingPrice);

      const updated = await updateRateCard(rateId, payload);
      if (updated) {
        setRateCards((prev) =>
          prev.map((c) => ((c._id || c.id) === rateId ? { ...c, ...updated } : c))
        );
      }
      setFeedback({ type: 'success', text: `Updated rate for ${card.name}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || `Failed to update ${card.name}.`,
      });
    } finally {
      setSavingRateId(null);
    }
  };

  const handleQrFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (newQrPreview) URL.revokeObjectURL(newQrPreview);
    setNewQrFile(file);
    setNewQrPreview(URL.createObjectURL(file));
  };

  const handleUploadQr = async (e) => {
    e.preventDefault();
    if (!newUpiId.trim() || !newQrFile) {
      setFeedback({ type: 'error', text: 'Provide both a UPI ID and a QR image file.' });
      return;
    }
    setUploadingQr(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('upiId', newUpiId.trim());
      if (newQrLabel.trim()) formData.append('label', newQrLabel.trim());
      formData.append('qrImage', newQrFile);

      const created = await createQrCode(formData);
      if (created) setQrCodes((prev) => [created, ...prev]);
      setNewQrLabel('');
      setNewUpiId('');
      setNewQrFile(null);
      if (newQrPreview) URL.revokeObjectURL(newQrPreview);
      setNewQrPreview('');
      setFeedback({ type: 'success', text: 'New UPI QR code uploaded.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'QR upload failed.',
      });
    } finally {
      setUploadingQr(false);
    }
  };

  const handleToggleQr = async (qrId) => {
    setFeedback(null);
    try {
      const updated = await toggleQrCode(qrId);
      setQrCodes((prev) =>
        prev.map((q) =>
          (q._id || q.id) === qrId
            ? updated || { ...q, isActive: !q.isActive }
            : updated?.isActive
              ? { ...q, isActive: false }
              : q
        )
      );
      setFeedback({ type: 'success', text: 'QR code status updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to toggle QR code.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Admin Operations Panel</h1>
          <p className="text-sm text-ink-muted">
            Manage order queue, partner assignments, individual rate cards, and UPI QR codes.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-btn bg-surface border border-border-subtle self-start">
          <button
            onClick={() => setActiveTab('orders')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn text-xs font-medium cursor-pointer transition-colors ${
              activeTab === 'orders'
                ? 'bg-brand-600 text-white'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" /> Orders
          </button>
          <button
            onClick={() => setActiveTab('rates')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn text-xs font-medium cursor-pointer transition-colors ${
              activeTab === 'rates'
                ? 'bg-brand-600 text-white'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Tags className="w-3.5 h-3.5" /> Rate Editor
          </button>
          <button
            onClick={() => setActiveTab('qr')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn text-xs font-medium cursor-pointer transition-colors ${
              activeTab === 'qr'
                ? 'bg-brand-600 text-white'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" /> UPI QR
          </button>
        </div>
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

      {/* TAB 1: ORDER QUEUE */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
              <p className="text-xs text-ink-muted">Total Orders</p>
              <p className="mt-1 text-2xl font-bold text-ink">{bookings.length}</p>
            </div>
            <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
              <p className="text-xs text-ink-muted">Awaiting Dispatch</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">
                {
                  bookings.filter((b) =>
                    ['Pending', 'Pending Verification', 'Confirmed'].includes(b.status)
                  ).length
                }
              </p>
            </div>
            <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
              <p className="text-xs text-ink-muted">Picked Up (Verify)</p>
              <p className="mt-1 text-2xl font-bold text-brand-600">
                {bookings.filter((b) => b.status === 'Picked Up').length}
              </p>
            </div>
            <div className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
              <p className="text-xs text-ink-muted">Completed Payouts</p>
              <p className="mt-1 text-2xl font-bold text-ink">₹{totalPayout}</p>
            </div>
          </div>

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

          <div className="bg-surface border border-border-subtle rounded-card overflow-x-auto shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-muted border-b border-border-subtle text-xs text-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Order / Customer</th>
                  <th className="px-4 py-3">Zone / Pincode</th>
                  <th className="px-4 py-3">Slot</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Net / Weight</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loadingOrders ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-ink-muted">
                      Loading orders...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-ink-muted">
                      No orders found for this filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((b) => (
                    <tr key={b.id} className="hover:bg-surface-muted/50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-xs text-ink">{b.id}</p>
                        <p className="text-[11px] text-ink-muted">
                          {b.customerName || 'Customer'}
                          {b.customerPhone ? ` • ${b.customerPhone}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">
                        {b.zone || '—'} {b.pincode ? `(${b.pincode})` : ''}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">
                        {b.date} ({b.slot})
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 text-brand-700 border border-brand-100">
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-ink">
                        {b.netAmount || b.measuredWeight
                          ? `₹${b.netAmount ?? b.finalPayout ?? 0} (${b.measuredWeight || 0} kg)`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {['Pending', 'Pending Verification', 'Confirmed'].includes(b.status) ? (
                          <button
                            onClick={() => {
                              setAssignTarget(b);
                              setPartnerIdInput('');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" /> Assign Partner
                          </button>
                        ) : b.status === 'Picked Up' ? (
                          <button
                            onClick={() => {
                              setCompleteTarget(b);
                              setPaymentMode('UPI');
                              setPaymentRefId('');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 cursor-pointer"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" /> Verify & Complete
                          </button>
                        ) : (
                          <span className="text-xs text-ink-muted">{b.partnerName || '—'}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: RATE EDITOR (PATCH /rate-cards/:rateId) */}
      {activeTab === 'rates' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
            <span className="text-xs font-semibold text-ink-muted">City:</span>
            {CITIES.map((c) => (
              <button
                key={c}
                onClick={() => setRateCity(c)}
                className={`px-3 py-1.5 rounded-btn text-xs font-medium border cursor-pointer ${
                  rateCity === c
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-surface-muted text-ink border-border-subtle'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {loadingRates ? (
            <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
              Loading {rateCity} rate cards...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {rateCards.map((card) => {
                const rateId = card._id || card.id;
                const isSaving = savingRateId === rateId;
                return (
                  <div
                    key={rateId}
                    className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">{card.name}</p>
                        <p className="text-[11px] text-ink-muted">
                          {card.category} • per {card.unit || 'kg'}
                        </p>
                      </div>

                      <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(card.outOfService)}
                          onChange={(e) =>
                            handleRateFieldChange(rateId, 'outOfService', e.target.checked)
                          }
                        />
                        Out of Service
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-ink-muted">
                          ₹ Price
                          <input
                            type="number"
                            min="0"
                            value={card.price ?? card.pricePerUnit ?? 0}
                            onChange={(e) =>
                              handleRateFieldChange(rateId, 'price', e.target.value)
                            }
                            className="ml-1.5 w-20 px-2 py-1 text-xs font-semibold text-right bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500 text-ink"
                          />
                        </label>

                        {card.nonWorkingPrice !== undefined && (
                          <label className="text-xs text-ink-muted">
                            Non-Working ₹
                            <input
                              type="number"
                              min="0"
                              value={card.nonWorkingPrice}
                              onChange={(e) =>
                                handleRateFieldChange(rateId, 'nonWorkingPrice', e.target.value)
                              }
                              className="ml-1.5 w-20 px-2 py-1 text-xs font-semibold text-right bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500 text-ink"
                            />
                          </label>
                        )}
                      </div>

                      <button
                        onClick={() => handleSaveSingleRate(card)}
                        disabled={isSaving}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {isSaving ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LIVE UPI QR MANAGER (/qr-codes) */}
      {activeTab === 'qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleUploadQr}
            className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-4 h-fit"
          >
            <div>
              <h2 className="text-base font-bold text-ink">Upload New UPI QR</h2>
              <p className="text-xs text-ink-muted">
                Saved to the backend via <code>POST /api/v1/qr-codes</code>.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Label (Optional)</label>
              <input
                type="text"
                value={newQrLabel}
                onChange={(e) => setNewQrLabel(e.target.value)}
                placeholder="e.g. Primary Guwahati Merchant QR"
                className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Merchant UPI ID</label>
              <input
                type="text"
                required
                value={newUpiId}
                onChange={(e) => setNewUpiId(e.target.value)}
                placeholder="e.g. scrapwalebhaiya@okaxis"
                className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">QR Code Image</label>
              <label className="flex flex-col items-center justify-center gap-2 p-5 border-2 border-dashed border-border-subtle rounded-card bg-surface-muted hover:border-brand-500 cursor-pointer">
                {newQrPreview ? (
                  <img
                    src={newQrPreview}
                    alt="QR preview"
                    className="w-36 h-36 object-contain bg-white p-2 rounded-btn border border-border-subtle"
                  />
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-brand-600" />
                    <span className="text-xs text-ink-muted">Click to select PNG / JPG QR</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={uploadingQr}
              className="w-full py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
            >
              {uploadingQr ? 'Uploading...' : 'Upload QR Code'}
            </button>
          </form>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-ink">Saved QR Codes</h2>
            {loadingQrs ? (
              <div className="bg-surface border border-border-subtle rounded-card p-6 text-center text-xs text-ink-muted">
                Loading QR codes...
              </div>
            ) : qrCodes.length === 0 ? (
              <div className="bg-surface border border-border-subtle rounded-card p-6 text-center text-xs text-ink-muted">
                No QR codes uploaded yet.
              </div>
            ) : (
              qrCodes.map((qr) => {
                const qrId = qr._id || qr.id;
                return (
                  <div
                    key={qrId}
                    className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      {(qr.qrImageUrl || qr.imageUrl || qr.qrImage) && (
                        <img
                          src={qr.qrImageUrl || qr.imageUrl || qr.qrImage}
                          alt={qr.upiId}
                          className="w-16 h-16 object-contain bg-white p-1 rounded-btn border border-border-subtle"
                        />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {qr.label || qr.upiId}
                        </p>
                        <p className="text-xs text-ink-muted">{qr.upiId}</p>
                        <span
                          className={`mt-1 inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            qr.isActive
                              ? 'bg-brand-50 text-brand-700 border border-brand-100'
                              : 'bg-surface-muted text-ink-muted border border-border-subtle'
                          }`}
                        >
                          {qr.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleQr(qrId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn border border-border-subtle text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                    >
                      <Power className="w-3.5 h-3.5 text-brand-600" />
                      {qr.isActive ? 'Deactivate' : 'Set Active'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ASSIGN PARTNER MODAL */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAssignSubmit}
            className="bg-surface border border-border-subtle rounded-card w-full max-w-sm p-5 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Assign Partner to {assignTarget.id}</h3>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Partner User ID (MongoDB <code>_id</code>)
              </label>
              <input
                type="text"
                required
                value={partnerIdInput}
                onChange={(e) => setPartnerIdInput(e.target.value)}
                placeholder="Paste partner _id..."
                className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="px-3.5 py-2 rounded-btn border border-border-subtle text-xs font-medium text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modalLoading}
                className="px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
              >
                {modalLoading ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VERIFY & COMPLETE SETTLEMENT MODAL */}
      {completeTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCompleteSubmit}
            className="bg-surface border border-border-subtle rounded-card w-full max-w-sm p-5 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">
                Verify & Complete {completeTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setCompleteTarget(null)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-btn bg-surface-muted border border-border-subtle text-xs space-y-1">
              <p>
                Measured Weight: <strong>{completeTarget.measuredWeight || 0} kg</strong>
              </p>
              <p>
                Net Settlement: <strong>₹{completeTarget.netAmount ?? completeTarget.finalPayout ?? 0}</strong>
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Payment Reference / UTR ID
                </label>
                <input
                  type="text"
                  required={paymentMode === 'UPI'}
                  value={paymentRefId}
                  onChange={(e) => setPaymentRefId(e.target.value)}
                  placeholder={paymentMode === 'UPI' ? 'e.g. UTR432198765432' : 'Cash receipt note'}
                  className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCompleteTarget(null)}
                className="px-3.5 py-2 rounded-btn border border-border-subtle text-xs font-medium text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modalLoading}
                className="px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
              >
                {modalLoading ? 'Completing...' : 'Mark Completed'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}