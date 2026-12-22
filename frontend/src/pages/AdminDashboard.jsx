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
} from 'lucide-react';
import {
  fetchBookings,
  assignPartner,
  fetchRates,
  updateCityRates,
} from '../lib/api';

const STATUS_FILTERS = ['All', 'Pending', 'Assigned', 'Completed', 'Cancelled'];
const CITIES = ['Guwahati', 'Patna'];
const QR_STORAGE_KEY = 'scrap_admin_upi_qr';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'rates' | 'qr'

  // Orders state
  const [bookings, setBookings] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [filter, setFilter] = useState('All');

  // Rate Editor state
  const [rateCity, setRateCity] = useState('Guwahati');
  const [cityRates, setCityRates] = useState({ standard: [], appliances: [] });
  const [savingRates, setSavingRates] = useState(false);
  const [rateSavedMsg, setRateSavedMsg] = useState('');

  // UPI QR Manager state
  const [upiId, setUpiId] = useState(() => {
    const saved = JSON.parse(localStorage.getItem(QR_STORAGE_KEY) || '{}');
    return saved.upiId || 'scrapwalebhaiya@upi';
  });
  const [qrPreview, setQrPreview] = useState(() => {
    const saved = JSON.parse(localStorage.getItem(QR_STORAGE_KEY) || '{}');
    return saved.qrImage || '';
  });
  const [qrSavedMsg, setQrSavedMsg] = useState('');

  // Load bookings via api.js
  useEffect(() => {
    let active = true;
    fetchBookings()
      .then((data) => {
        if (active) setBookings(data);
      })
      .finally(() => {
        if (active) setLoadingOrders(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load rates whenever rateCity changes
  useEffect(() => {
    let active = true;
    setRateSavedMsg('');
    fetchRates(rateCity).then((data) => {
      if (active && data) {
        setCityRates({
          standard: data.standard.map((item) => ({ ...item })),
          appliances: data.appliances.map((item) => ({ ...item })),
        });
      }
    });
    return () => {
      active = false;
    };
  }, [rateCity]);

  const filtered =
    filter === 'All' ? bookings : bookings.filter((b) => b.status === filter);

  const totalPayout = bookings
    .filter((b) => b.status === 'Completed')
    .reduce((sum, b) => sum + (b.finalPayout || 0), 0);

  const handleAssignPartner = async (id) => {
    await assignPartner(id, 'Partner Bhaiya');
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, status: 'Assigned', partnerName: 'Partner Bhaiya' } : b
      )
    );
  };

  const handleStandardPriceChange = (id, value) => {
    const price = Number(value) || 0;
    setCityRates((prev) => ({
      ...prev,
      standard: prev.standard.map((item) =>
        item.id === id ? { ...item, price } : item
      ),
    }));
  };

  const handleAppliancePriceChange = (id, field, value) => {
    const num = Number(value) || 0;
    setCityRates((prev) => ({
      ...prev,
      appliances: prev.appliances.map((item) =>
        item.id === id ? { ...item, [field]: num } : item
      ),
    }));
  };

  const handleSaveRates = async () => {
    setSavingRates(true);
    setRateSavedMsg('');
    try {
      await updateCityRates(rateCity, cityRates);
      setRateSavedMsg(`Saved ${rateCity} rates! Rate Card updated.`);
    } finally {
      setSavingRates(false);
    }
  };

  const handleQrFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setQrPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSaveQr = (e) => {
    e.preventDefault();
    localStorage.setItem(
      QR_STORAGE_KEY,
      JSON.stringify({ upiId: upiId.trim(), qrImage: qrPreview })
    );
    setQrSavedMsg('UPI ID and QR image saved.');
  };

  return (
    <div className="space-y-6">
      {/* Header + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Admin Operations Panel</h1>
          <p className="text-sm text-ink-muted">
            Manage Guwahati & Patna pickups, daily scrap rates, and UPI payout QR.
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

      {/* TAB 1: ORDER QUEUE */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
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
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">City / Zone</th>
                  <th className="px-4 py-3">Slot</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payout</th>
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
                            onClick={() => handleAssignPartner(b.id)}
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
      )}

      {/* TAB 2: RATE EDITOR */}
      {activeTab === 'rates' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-border-subtle rounded-card p-4 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink-muted">Editing City:</span>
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

            <button
              onClick={handleSaveRates}
              disabled={savingRates}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingRates ? 'Saving...' : `Save ${rateCity} Rates`}
            </button>
          </div>

          {rateSavedMsg && (
            <div className="p-3 rounded-btn bg-brand-50 border border-brand-100 text-xs font-medium text-brand-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {rateSavedMsg}
            </div>
          )}

          {/* Standard Scrap Rates */}
          <div className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-ink">Standard Scrap (₹ per kg)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {cityRates.standard.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-btn bg-surface-muted border border-border-subtle flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{item.name}</p>
                    <p className="text-[11px] text-ink-muted">{item.category}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-ink-muted">₹</span>
                    <input
                      type="number"
                      min="0"
                      value={item.price}
                      onChange={(e) => handleStandardPriceChange(item.id, e.target.value)}
                      className="w-20 px-2 py-1 text-sm font-semibold text-right bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Appliance Rates */}
          <div className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-ink">Large Appliances (₹ per piece)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {cityRates.appliances.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-btn bg-surface-muted border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <span className="text-sm font-medium text-ink">{item.name}</span>
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] text-ink-muted">
                      Working ₹
                      <input
                        type="number"
                        min="0"
                        value={item.workingPrice}
                        onChange={(e) =>
                          handleAppliancePriceChange(item.id, 'workingPrice', e.target.value)
                        }
                        className="ml-1 w-20 px-2 py-1 text-xs font-semibold text-right bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </label>
                    <label className="text-[11px] text-ink-muted">
                      Non-Working ₹
                      <input
                        type="number"
                        min="0"
                        value={item.nonWorkingPrice}
                        onChange={(e) =>
                          handleAppliancePriceChange(item.id, 'nonWorkingPrice', e.target.value)
                        }
                        className="ml-1 w-20 px-2 py-1 text-xs font-semibold text-right bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: UPI QR MANAGER */}
      {activeTab === 'qr' && (
        <form
          onSubmit={handleSaveQr}
          className="max-w-lg bg-surface border border-border-subtle rounded-card p-6 shadow-xs space-y-5"
        >
          <div>
            <h2 className="text-base font-bold text-ink">UPI Payout QR Manager</h2>
            <p className="text-xs text-ink-muted">
              Set the official merchant UPI ID and QR code displayed to partners and customers.
            </p>
          </div>

          {qrSavedMsg && (
            <div className="p-3 rounded-btn bg-brand-50 border border-brand-100 text-xs font-medium text-brand-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {qrSavedMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Merchant UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="e.g. scrapwalebhaiya@okaxis"
              className="w-full px-3 py-2 text-sm bg-surface-muted border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">QR Code Image</label>
            <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-border-subtle rounded-card bg-surface-muted hover:border-brand-500 cursor-pointer transition-colors">
              {qrPreview ? (
                <img
                  src={qrPreview}
                  alt="UPI QR Preview"
                  className="w-44 h-44 object-contain rounded-btn bg-white p-2 border border-border-subtle"
                />
              ) : (
                <>
                  <Upload className="w-6 h-6 text-brand-600" />
                  <span className="text-xs text-ink-muted">Click to upload PNG / JPG QR code</span>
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
            className="w-full py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 cursor-pointer"
          >
            Save UPI Settings
          </button>
        </form>
      )}
    </div>
  );
}