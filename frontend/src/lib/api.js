import { auth } from './firebase';
import { SCRAP_RATES, SERVICE_ZONES } from '../data/mockData';

const RAW_BASE = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, '') || '';
export const API_V1_BASE = RAW_BASE
  ? RAW_BASE.endsWith('/api/v1')
    ? RAW_BASE
    : RAW_BASE.endsWith('/api')
      ? `${RAW_BASE}/v1`
      : `${RAW_BASE}/api/v1`
  : '';

export const isLiveApi = Boolean(API_V1_BASE);

async function request(path, options = {}) {
  const token =
    localStorage.getItem('accessToken') || (await auth.currentUser?.getIdToken());
  const isFormData = options.body instanceof FormData;

  const res = await fetch(`${API_V1_BASE}${path}`, {
    ...options,
    headers: {
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const body = res.status === 204 ? null : await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = body?.message || body?.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.response = { status: res.status, data: { ...body, message } };
    throw err;
  }

  return body;
}

// Normalizes live MongoDB booking documents so existing UI components read consistent fields
export function normalizeBooking(b) {
  if (!b) return null;
  const zoneObj = typeof b.zoneId === 'object' && b.zoneId !== null ? b.zoneId : null;
  const partnerObj = typeof b.partnerId === 'object' && b.partnerId !== null ? b.partnerId : null;
  const items = b.actualItems?.length ? b.actualItems : b.estimatedItems || [];

  const measuredWeight =
    b.measuredWeight ??
    (b.actualItems?.length
      ? b.actualItems.reduce((sum, i) => sum + Number(i.weight || i.quantity || 0), 0)
      : 0);

  return {
    ...b,
    id: b._id || b.id,
    date: b.slotDate ? String(b.slotDate).split('T')[0] : b.date || '',
    slot: b.slotWindow || b.slot || '',
    zone: zoneObj?.name || b.zone || '',
    city: zoneObj?.city || b.city || '',
    partnerName: partnerObj?.name || b.partnerName || '',
    finalPayout: b.netAmount ?? b.finalPayout ?? 0,
    grossAmount: b.grossAmount ?? 0,
    netAmount: b.netAmount ?? b.finalPayout ?? 0,
    measuredWeight,
    categories:
      b.categories ||
      items.map((i) => i.name || i.rateCardId?.name || i.category || 'Scrap Item'),
  };
}

export function isWithinTwoHourCutoff(dateStr, slotStr) {
  if (!dateStr || !slotStr) return false;
  const startMatch = slotStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!startMatch) return false;

  let hours = parseInt(startMatch[1], 10);
  const minutes = parseInt(startMatch[2], 10);
  const meridiem = startMatch[3].toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  const [y, m, d] = dateStr.split('-').map(Number);
  const slotStart = new Date(y, m - 1, d, hours, minutes, 0);
  return slotStart.getTime() - Date.now() < 2 * 60 * 60 * 1000;
}

// --- Zones & Availability (#5) ---
export async function fetchZones(city) {
  if (!isLiveApi) return SERVICE_ZONES[city] || [];
  const res = await request(`/zones?city=${encodeURIComponent(city)}`);
  return res?.data?.zones || res?.data || [];
}

export async function lookupZoneByPincode(pincode) {
  if (!isLiveApi) {
    const city = pincode.startsWith('8') ? 'Patna' : 'Guwahati';
    const z = (SERVICE_ZONES[city] || [])[0];
    return { _id: z?.name || 'mock-zone', name: z?.name, days: z?.days, city };
  }
  const res = await request(`/zones/lookup?pincode=${encodeURIComponent(pincode)}`);
  return res?.data?.zone || null;
}

export async function fetchZoneAvailability(zoneId, date) {
  if (!isLiveApi) {
    return [
      { window: '10:00 AM - 1:00 PM', available: true },
      { window: '1:00 PM - 4:00 PM', available: true },
      { window: '4:00 PM - 7:00 PM', available: true },
    ];
  }
  const res = await request(
    `/zones/${encodeURIComponent(zoneId)}/availability?date=${encodeURIComponent(date)}`
  );
  return res?.data?.slots || res?.data || [];
}

// --- Rate Cards (#12) ---
export async function fetchRateCards(city) {
  if (!isLiveApi) {
    const cityData = SCRAP_RATES[city] || SCRAP_RATES.Guwahati;
    return [
      ...cityData.standard.map((item) => ({
        _id: String(item.id),
        name: item.name,
        category: item.category,
        price: item.price,
        unit: item.unit || 'kg',
        isAppliance: false,
        outOfService: Boolean(item.outOfService),
      })),
      ...cityData.appliances.map((item) => ({
        _id: String(item.id),
        name: item.name,
        category: 'Large Appliances',
        price: item.workingPrice,
        nonWorkingPrice: item.nonWorkingPrice,
        unit: 'piece',
        isAppliance: true,
        outOfService: Boolean(item.outOfService),
      })),
    ];
  }
  const res = await request(`/rate-cards?city=${encodeURIComponent(city)}`);
  return res?.data?.rateCards || res?.data || [];
}

export async function updateRateCard(rateId, fields) {
  const res = await request(`/rate-cards/${encodeURIComponent(rateId)}`, {
    method: 'PATCH',
    body: JSON.stringify(fields),
  });
  return res?.data?.rateCard || res?.data;
}

// --- Customer Bookings (#4, #6, #7, #8) ---
export async function createBooking(formData) {
  const res = await request('/bookings', {
    method: 'POST',
    body: formData, // multipart/form-data
  });
  return normalizeBooking(res?.data?.booking || res?.data);
}

export async function fetchMyBookings() {
  const res = await request('/bookings/my');
  const list = res?.data?.bookings || res?.data || [];
  return list.map(normalizeBooking);
}

export async function fetchBookings(params = {}) {
  // Default helper used by Dashboard -> customer's own bookings
  if (params.scope === 'admin') return fetchAdminBookings(params);
  return fetchMyBookings();
}

export async function modifyBooking(bookingId, { action, newSlotDate, newSlotWindow }) {
  const res = await request(`/bookings/${encodeURIComponent(bookingId)}/modify`, {
    method: 'PATCH',
    body: JSON.stringify({ action, newSlotDate, newSlotWindow }),
  });
  return normalizeBooking(res?.data?.booking || res?.data);
}

export async function cancelBooking(bookingId) {
  return modifyBooking(bookingId, { action: 'cancel' });
}

export async function rescheduleBooking(bookingId, { date, slot }) {
  return modifyBooking(bookingId, {
    action: 'reschedule',
    newSlotDate: date,
    newSlotWindow: slot,
  });
}

// --- Admin Operations (#6, #9, #11) ---
export async function fetchAdminBookings(params = {}) {
  const clean = Object.fromEntries(
    Object.entries(params).filter(([k, v]) => k !== 'scope' && v && v !== 'All')
  );
  const qs = new URLSearchParams(clean).toString();
  const res = await request(`/admin/bookings${qs ? `?${qs}` : ''}`);
  const list = res?.data?.bookings || res?.data || [];
  return list.map(normalizeBooking);
}

export async function assignPartner(bookingId, partnerId) {
  const res = await request(`/admin/bookings/${encodeURIComponent(bookingId)}/assign`, {
    method: 'PATCH',
    body: JSON.stringify({ partnerId }),
  });
  return normalizeBooking(res?.data?.booking || res?.data);
}

export async function completeAdminBooking(bookingId, { paymentMode, paymentRefId }) {
  const res = await request(`/admin/bookings/${encodeURIComponent(bookingId)}/complete`, {
    method: 'PATCH',
    body: JSON.stringify({ paymentMode, paymentRefId }),
  });
  return normalizeBooking(res?.data?.booking || res?.data);
}

// --- Partner Pickups (#10) ---
export async function fetchPartnerPickups() {
  const res = await request('/partner/pickups');
  const list = res?.data?.pickups || res?.data?.bookings || res?.data || [];
  return list.map(normalizeBooking);
}

export async function submitPartnerPickup(bookingId, { actualItems, scaleProofPhoto }) {
  const formData = new FormData();
  formData.append('actualItems', JSON.stringify(actualItems));
  if (scaleProofPhoto) {
    formData.append('scaleProofPhoto', scaleProofPhoto);
  }
  const res = await request(`/partner/pickups/${encodeURIComponent(bookingId)}/submit`, {
    method: 'POST',
    body: formData,
  });
  return normalizeBooking(res?.data?.booking || res?.data);
}

// --- QR Code Management (#15) ---
export async function fetchQrCodes() {
  const res = await request('/qr-codes');
  return res?.data?.qrCodes || res?.data || [];
}

export async function createQrCode(formData) {
  const res = await request('/qr-codes', {
    method: 'POST',
    body: formData,
  });
  return res?.data?.qrCode || res?.data;
}

export async function toggleQrCode(qrId) {
  const res = await request(`/qr-codes/${encodeURIComponent(qrId)}/toggle`, {
    method: 'PATCH',
  });
  return res?.data?.qrCode || res?.data;
}