import { useEffect, useState, useCallback } from 'react';
import AdminAnalyticsTab from '../components/admin/AdminAnalyticsTab';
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
  PhoneCall,
  MapPinOff,
  Plus,
  BarChart3,
} from 'lucide-react';
import {
  fetchAdminBookings,
  verifyAdminBooking,
  fetchAdminPartners,
  assignPartner,
  completeAdminBooking,
  fetchZones,
  pauseZone,
  fetchRateCards,
  createRateCard,
  updateRateCard,
  fetchQrCodes,
  createQrCode,
  toggleQrCode,
} from '../lib/api';

const STATUS_FILTERS = [
  'All',
  'Pending Verification',
  'Confirmed',
  'Reschedule Required',
  'Assigned',
  'Picked Up',
  'Completed',
  'Cancelled',
];
const VERIFY_OUTCOMES = ['Confirmed', 'Reschedule Required', 'Cancelled'];
const CITIES = ['Guwahati', 'Patna'];
const RATE_CATEGORIES = ['Paper', 'Plastic', 'Metals', 'Appliances/E-Waste'];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'zones' | 'rates' | 'qr'
  const [feedback, setFeedback] = useState(null);

  // Orders & Filters
  const [bookings, setBookings] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [zoneFilter, setZoneFilter] = useState('All');
  const [allZones, setAllZones] = useState([]);
  const [partners, setPartners] = useState([]);

  // Modals: Verify, Assign, Complete, Pause Zone
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [verifyOutcome, setVerifyOutcome] = useState('Confirmed');
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedPartnerId, setSelectedPartnerId] = useState('');
  const [completeTarget, setCompleteTarget] = useState(null);
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [paymentRefId, setPaymentRefId] = useState('');
  const [pauseTarget, setPauseTarget] = useState(null);
  const [rescheduleToDate, setRescheduleToDate] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  // Rate Editor (Create + Edit)
  const [rateCity, setRateCity] = useState('Guwahati');
  const [rateCards, setRateCards] = useState([]);
  const [loadingRates, setLoadingRates] = useState(false);
  const [savingRateId, setSavingRateId] = useState(null);
  const [newRate, setNewRate] = useState({
    name: '',
    category: 'Paper',
    unit: 'kg',
    condition: 'standard',
    fixedPrice: '',
  });
  const [creatingRate, setCreatingRate] = useState(false);

  // QR Codes
  const [qrCodes, setQrCodes] = useState([]);
  const [loadingQrs, setLoadingQrs] = useState(false);
  const [newQrLabel, setNewQrLabel] = useState('');
  const [newUpiId, setNewUpiId] = useState('');
  const [newQrFile, setNewQrFile] = useState(null);
  const [newQrPreview, setNewQrPreview] = useState('');
  const [uploadingQr, setUploadingQr] = useState(false);

  // Load zones (for both order filter & Zone Controls tab) + partners list
  const loadZonesAndPartners = useCallback(async () => {
    try {
      const [gZones, pZones, partnerList] = await Promise.all([
        fetchZones('Guwahati').catch(() => []),
        fetchZones('Patna').catch(() => []),
        fetchAdminPartners().catch(() => []),
      ]);
      setAllZones([...(Array.isArray(gZones) ? gZones : []), ...(Array.isArray(pZones) ? pZones : [])]);
      setPartners(Array.isArray(partnerList) ? partnerList : []);
    } catch (err) {
      console.error('Failed loading zones/partners:', err);
    }
  }, []);

  useEffect(() => {
    loadZonesAndPartners();
  }, [loadZonesAndPartners]);

  // Load Admin Orders whenever status/zone filters change
  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const data = await fetchAdminBookings({
        status: statusFilter !== 'All' ? statusFilter : undefined,
        zoneId: zoneFilter !== 'All' ? zoneFilter : undefined,
      });
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to load admin bookings.',
      });
    } finally {
      setLoadingOrders(false);
    }
  }, [statusFilter, zoneFilter]);

  useEffect(() => {
    if (activeTab === 'orders') loadOrders();
  }, [activeTab, loadOrders]);

  // Load Rate Cards
  useEffect(() => {
    if (activeTab !== 'rates') return;
    let active = true;
    setLoadingRates(true);
    fetchRateCards(rateCity, { includeUnavailable: true })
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

  // Load QR Codes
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

  // --- Handlers ---
  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!verifyTarget) return;
    setModalLoading(true);
    setFeedback(null);
    try {
      await verifyAdminBooking(verifyTarget.id, verifyOutcome);
      setFeedback({
        type: 'success',
        text: `Booking ${verifyTarget.id} updated to "${verifyOutcome}".`,
      });
      setVerifyTarget(null);
      await loadOrders();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Verification failed.',
      });
    } finally {
      setModalLoading(false);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignTarget || !selectedPartnerId) return;
    setModalLoading(true);
    setFeedback(null);
    try {
      await assignPartner(assignTarget.id, selectedPartnerId);
      setFeedback({ type: 'success', text: `Partner assigned to ${assignTarget.id}.` });
      setAssignTarget(null);
      setSelectedPartnerId('');
      await loadOrders();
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
      await completeAdminBooking(completeTarget.id, {
        paymentMode,
        paymentRefId: paymentRefId.trim(),
      });
      setFeedback({ type: 'success', text: `Booking ${completeTarget.id} marked Completed.` });
      setCompleteTarget(null);
      setPaymentRefId('');
      await loadOrders();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Completion failed.',
      });
    } finally {
      setModalLoading(false);
    }
  };

  const handlePauseZoneSubmit = async (e) => {
    e.preventDefault();
    if (!pauseTarget) return;
    setModalLoading(true);
    setFeedback(null);
    try {
      const zoneId = pauseTarget._id || pauseTarget.id;
      await pauseZone(zoneId, {
        isPaused: true,
        rescheduleToDate: rescheduleToDate || undefined,
      });
      setFeedback({
        type: 'success',
        text: `Zone "${pauseTarget.zoneName || pauseTarget.name}" paused${
          rescheduleToDate ? ` (bookings rescheduled to ${rescheduleToDate})` : ''
        }.`,
      });
      setPauseTarget(null);
      setRescheduleToDate('');
      await loadZonesAndPartners();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Could not pause zone.',
      });
    } finally {
      setModalLoading(false);
    }
  };

  const handleResumeZone = async (zone) => {
    setFeedback(null);
    try {
      await pauseZone(zone._id || zone.id, { isPaused: false });
      setFeedback({ type: 'success', text: `Zone "${zone.zoneName || zone.name}" resumed.` });
      await loadZonesAndPartners();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Could not resume zone.',
      });
    }
  };

  const handleCreateRate = async (e) => {
    e.preventDefault();
    if (!newRate.name.trim() || !newRate.fixedPrice) return;
    setCreatingRate(true);
    setFeedback(null);
    try {
      const payload = {
        city: rateCity,
        itemName: { en: newRate.name.trim(), as: '', hi: '', bn: '', bho: '' },
        category: newRate.category,
        unit: newRate.unit,
        condition: newRate.condition,
        fixedPrice: Number(newRate.fixedPrice),
        isAvailable: true,
      };
      const created = await createRateCard(payload);
      if (created) setRateCards((prev) => [created, ...prev]);
      setNewRate({ name: '', category: 'Paper', unit: 'kg', condition: 'standard', fixedPrice: '' });
      setFeedback({ type: 'success', text: `Added "${payload.itemName.en}" to ${rateCity} rate card.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to create rate card.',
      });
    } finally {
      setCreatingRate(false);
    }
  };

  const handleRateFieldChange = (rateId, field, value) => {
    setRateCards((prev) =>
      prev.map((card) => {
        if ((card._id || card.id) !== rateId) return card;
        if (field === 'isAvailable') {
          return { ...card, isAvailable: value, outOfService: !value };
        }
        if (field === 'fixedPrice') {
          return { ...card, fixedPrice: value, price: value };
        }
        return { ...card, [field]: value };
      })
    );
  };

  const handleSaveSingleRate = async (card) => {
    const rateId = card._id || card.id;
    setSavingRateId(rateId);
    setFeedback(null);
    try {
      const payload = {
        fixedPrice: Number(card.fixedPrice ?? card.price ?? 0),
        isAvailable: card.isAvailable !== undefined ? Boolean(card.isAvailable) : !card.outOfService,
      };
      const updated = await updateRateCard(rateId, payload);
      if (updated) {
        setRateCards((prev) =>
          prev.map((c) => ((c._id || c.id) === rateId ? { ...c, ...updated } : c))
        );
      }
      setFeedback({ type: 'success', text: `Updated rate for ${card.itemName?.en || card.name}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || `Failed to update ${card.itemName?.en || card.name}.`,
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
      formData.append('label', newQrLabel.trim() || newUpiId.trim());
      formData.append('upiId', newUpiId.trim());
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
      {/* Header + 5 Admin Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Operations Console
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-0.5">
            Admin Operations Panel
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Verify bookings, assign partners, pause zones, edit rates, and manage UPI QRs.
          </p>
        </div>

        <div className="inline-flex flex-wrap p-1 rounded-xl bg-surface border border-border-subtle self-start shadow-xs">
          {[
            { id: 'orders', label: 'Orders', Icon: ClipboardList },
            { id: 'zones', label: 'Zones', Icon: MapPinOff },
            { id: 'rates', label: 'Rate Editor', Icon: Tags },
            { id: 'qr', label: 'UPI QR', Icon: QrCode },
            { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn text-xs font-medium cursor-pointer transition-colors ${
                activeTab === id
                  ? 'bg-brand-600 text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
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
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Filter className="w-4 h-4 text-ink-muted" />
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-surface text-ink-muted border-border-subtle hover:text-ink'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="All">All Zones</option>
              {allZones.map((z) => (
                <option key={z._id || z.id || z.zoneName} value={z._id || z.id}>
                  {z.city ? `${z.city} — ` : ''}
                  {z.zoneName || z.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-surface border border-border-subtle rounded-2xl overflow-x-auto shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-muted border-b border-border-subtle text-xs text-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Order / Customer</th>
                  <th className="px-4 py-3">Zone / Pincode</th>
                  <th className="px-4 py-3">Slot</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loadingOrders ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-ink-muted">
                      Loading orders...
                    </td>
                  </tr>
                ) : bookings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-ink-muted">
                      No orders match these filters.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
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
                      <td className="px-4 py-3 text-right space-x-1.5">
                        {(b.status === 'Pending Verification' || b.status === 'Pending') && (
                          <button
                            onClick={() => {
                              setVerifyTarget(b);
                              setVerifyOutcome('Confirmed');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-btn bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
                          >
                            <PhoneCall className="w-3.5 h-3.5" /> Verify
                          </button>
                        )}
                        {['Confirmed', 'Reschedule Required'].includes(b.status) && (
                          <button
                            onClick={() => {
                              setAssignTarget(b);
                              setSelectedPartnerId(partners[0]?._id || partners[0]?.id || '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-btn bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" /> Assign
                          </button>
                        )}
                        {b.status === 'Picked Up' && (
                          <button
                            onClick={() => {
                              setCompleteTarget(b);
                              setPaymentMode('UPI');
                              setPaymentRefId('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-btn bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 cursor-pointer"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" /> Complete
                          </button>
                        )}
                        {!['Pending', 'Pending Verification', 'Confirmed', 'Reschedule Required', 'Picked Up'].includes(
                          b.status
                        ) && <span className="text-xs text-ink-muted">{b.partnerName || '—'}</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ZONE CONTROLS (PAUSE & BULK RESCHEDULE) */}
      {activeTab === 'zones' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {allZones.length === 0 ? (
            <div className="bg-surface border border-border-subtle rounded-card p-6 text-sm text-ink-muted">
              No zones loaded from backend.
            </div>
          ) : (
            allZones.map((z) => {
              const zid = z._id || z.id || z.zoneName;
              const paused = Boolean(z.isPaused);
              const activeDaysText = Array.isArray(z.activeDays)
                ? z.activeDays.map((d) => d.slice(0, 3)).join(', ')
                : z.days || '';
              return (
                <div
                  key={zid}
                  className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-ink">{z.zoneName || z.name}</p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          paused
                            ? 'bg-red-50 text-status-cancelled border border-red-200'
                            : 'bg-brand-50 text-brand-700 border border-brand-100'
                        }`}
                      >
                        {paused ? 'Paused' : 'Active'}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {z.city || 'Pilot City'} {activeDaysText ? `• ${activeDaysText}` : ''}
                    </p>
                  </div>

                  {paused ? (
                    <button
                      onClick={() => handleResumeZone(z)}
                      className="px-3 py-1.5 rounded-btn bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 cursor-pointer"
                    >
                      Resume Zone
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setPauseTarget(z);
                        setRescheduleToDate('');
                      }}
                      className="px-3 py-1.5 rounded-btn border border-red-200 text-status-cancelled text-xs font-medium hover:bg-red-50 cursor-pointer"
                    >
                      Pause Zone
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: RATE EDITOR (POST + PATCH /rate-cards) */}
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

          {/* Add New Rate Card Form */}
          <form
            onSubmit={handleCreateRate}
            className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs space-y-3"
          >
            <p className="text-xs font-bold text-ink flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-brand-600" /> Add New Rate Card ({rateCity})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              <input
                type="text"
                required
                placeholder="Item name (e.g. Brass)"
                value={newRate.name}
                onChange={(e) => setNewRate((p) => ({ ...p, name: e.target.value }))}
                className="px-3 py-1.5 text-xs bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
              />
              <select
                value={newRate.category}
                onChange={(e) => {
                  const cat = e.target.value;
                  const isApp = cat === 'Appliances/E-Waste';
                  setNewRate((p) => ({
                    ...p,
                    category: cat,
                    unit: isApp ? 'piece' : 'kg',
                    condition: isApp ? 'working' : 'standard',
                  }));
                }}
                className="px-3 py-1.5 text-xs bg-surface-muted border border-border-subtle rounded-btn outline-none"
              >
                {RATE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={newRate.condition}
                onChange={(e) => setNewRate((p) => ({ ...p, condition: e.target.value }))}
                className="px-3 py-1.5 text-xs bg-surface-muted border border-border-subtle rounded-btn outline-none"
              >
                <option value="standard">Standard</option>
                <option value="working">Working</option>
                <option value="non-working">Non-Working</option>
              </select>
              <input
                type="number"
                required
                min="0"
                placeholder="₹ Fixed Price"
                value={newRate.fixedPrice}
                onChange={(e) => setNewRate((p) => ({ ...p, fixedPrice: e.target.value }))}
                className="px-3 py-1.5 text-xs bg-surface-muted border border-border-subtle rounded-btn outline-none"
              />
              <button
                type="submit"
                disabled={creatingRate}
                className="px-3 py-1.5 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
              >
                {creatingRate ? 'Adding...' : 'Add Item'}
              </button>
            </div>
          </form>

          {loadingRates ? (
            <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
              Loading {rateCity} rate cards...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {rateCards.map((card) => {
                const rateId = card._id || card.id;
                const isSaving = savingRateId === rateId;
                const isAvail = card.isAvailable !== undefined ? Boolean(card.isAvailable) : !card.outOfService;
                return (
                  <div
                    key={rateId}
                    className="bg-surface border border-border-subtle rounded-card p-4 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {card.itemName?.en || card.name}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {card.category} • {card.condition || 'standard'} • per {card.unit || 'kg'}
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!isAvail}
                          onChange={(e) =>
                            handleRateFieldChange(rateId, 'isAvailable', !e.target.checked)
                          }
                        />
                        Unavailable
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-ink-muted">
                          ₹
                          <input
                            type="number"
                            min="0"
                            value={card.fixedPrice ?? card.price ?? 0}
                            onChange={(e) =>
                              handleRateFieldChange(rateId, 'fixedPrice', e.target.value)
                            }
                            className="ml-1 w-24 px-2 py-1 text-xs font-semibold text-right bg-surface-muted border border-border-subtle rounded-btn text-ink"
                          />
                        </label>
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

      {/* TAB 4: LIVE UPI QR MANAGER */}
      {activeTab === 'qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleUploadQr}
            className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-4 h-fit"
          >
            <h2 className="text-base font-bold text-ink">Upload New UPI QR</h2>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Label</label>
              <input
                type="text"
                required
                value={newQrLabel}
                onChange={(e) => setNewQrLabel(e.target.value)}
                placeholder="e.g. Primary Guwahati QR"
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
                placeholder="e.g. kabaduncle@okaxis"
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
                        <p className="text-sm font-semibold text-ink">{qr.label || qr.upiId}</p>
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

      {activeTab === 'analytics' && <AdminAnalyticsTab />}

      {/* VERIFY BOOKING MODAL */}
      {verifyTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleVerifySubmit}
            className="bg-surface border border-border-subtle rounded-card w-full max-w-sm p-5 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Verify Booking {verifyTarget.id}</h3>
              <button
                type="button"
                onClick={() => setVerifyTarget(null)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              Customer: <strong>{verifyTarget.customerName}</strong> ({verifyTarget.customerPhone})
            </p>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Verification Outcome</label>
              <select
                value={verifyOutcome}
                onChange={(e) => setVerifyOutcome(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none"
              >
                {VERIFY_OUTCOMES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVerifyTarget(null)}
                className="px-3.5 py-2 rounded-btn border border-border-subtle text-xs font-medium text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modalLoading}
                className="px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
              >
                {modalLoading ? 'Saving...' : 'Save Verification'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ASSIGN PARTNER MODAL (DROPDOWN FROM /admin/partners) */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAssignSubmit}
            className="bg-surface border border-border-subtle rounded-card w-full max-w-sm p-5 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Assign Partner</h3>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Select Partner</label>
              {partners.length === 0 ? (
                <p className="text-xs text-status-cancelled">
                  No partner accounts found in database.
                </p>
              ) : (
                <select
                  required
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none"
                >
                  <option value="">Choose a partner...</option>
                  {partners.map((p) => (
                    <option key={p._id || p.id} value={p._id || p.id}>
                      {p.name || p.email} {p.phone ? `(${p.phone})` : ''}
                    </option>
                  ))}
                </select>
              )}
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
                disabled={modalLoading || !selectedPartnerId}
                className="px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
              >
                {modalLoading ? 'Assigning...' : 'Assign Partner'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PAUSE ZONE MODAL */}
      {pauseTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handlePauseZoneSubmit}
            className="bg-surface border border-border-subtle rounded-card w-full max-w-sm p-5 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Pause Zone: {pauseTarget.zoneName || pauseTarget.name}</h3>
              <button
                type="button"
                onClick={() => setPauseTarget(null)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Bulk-Reschedule Affected Bookings To <span className="font-normal text-ink-muted">(Optional)</span>
              </label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={rescheduleToDate}
                onChange={(e) => setRescheduleToDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPauseTarget(null)}
                className="px-3.5 py-2 rounded-btn border border-border-subtle text-xs font-medium text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modalLoading}
                className="px-4 py-2 rounded-btn bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
              >
                {modalLoading ? 'Pausing...' : 'Confirm Pause'}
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
              <h3 className="text-base font-bold text-ink">Complete {completeTarget.id}</h3>
              <button
                type="button"
                onClick={() => setCompleteTarget(null)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="AdminQR">AdminQR (Customer Paid)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Payment Reference / UTR ID{' '}
                  {paymentMode === 'Cash' && (
                    <span className="font-normal text-ink-muted">(Optional)</span>
                  )}
                </label>
                <input
                  type="text"
                  required={paymentMode === 'UPI' || paymentMode === 'AdminQR'}
                  value={paymentRefId}
                  onChange={(e) => setPaymentRefId(e.target.value)}
                  placeholder={
                    paymentMode === 'Cash'
                      ? 'Cash receipt note (optional)'
                      : 'e.g. UTR432198765432'
                  }
                  className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none"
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