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

export function getRoleHomePath(role) {
  const r = String(role || 'customer').toLowerCase();
  if (r === 'admin') return '/admin';
  if (r === 'partner') return '/partner';
  return '/dashboard';
}

export function wakeUpBackend() {
  if (!API_V1_BASE) return;
  fetch(`${API_V1_BASE}/health`, { method: 'GET', cache: 'no-store' }).catch(() => {});
}

let refreshInFlight = null;

export async function refreshAccessToken() {
  if (refreshInFlight) return refreshInFlight;

  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken || !API_V1_BASE) return null;

  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_V1_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        return null;
      }
      const envelope = await res.json().catch(() => ({}));
      const payload = envelope?.data || envelope;
      const newAccess = payload?.accessToken;
      const newRefresh = payload?.refreshToken;
      if (newAccess) localStorage.setItem('accessToken', newAccess);
      if (newRefresh) localStorage.setItem('refreshToken', newRefresh);
      return newAccess || null;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function request(path, options = {}, _retried = false) {
  const token = localStorage.getItem('accessToken');
  const isFormData = options.body instanceof FormData;

  const res = await fetch(`${API_V1_BASE}${path}`, {
    ...options,
    headers: {
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401 && !_retried && localStorage.getItem('refreshToken')) {
    const freshToken = await refreshAccessToken();
    if (freshToken) {
      return request(path, options, true);
    }
  }

  const body = res.status === 204 ? null : await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = body?.message || body?.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.response = { status: res.status, data: { ...body, message } };
    throw err;
  }

  return body;
}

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
    zone: zoneObj?.zoneName || zoneObj?.name || b.zone || '',
    city: zoneObj?.city || b.city || '',
    partnerName: partnerObj?.name || b.partnerName || '',
    finalPayout: b.netAmount ?? b.finalPayout ?? 0,
    grossAmount: b.grossAmount ?? 0,
    netAmount: b.netAmount ?? b.finalPayout ?? 0,
    measuredWeight,
    categories:
      b.categories ||
      items.map(
        (i) => i.itemName?.en || i.itemName || i.name || i.rateCardId?.itemName?.en || i.category || 'Scrap Item'
      ),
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

// --- Rate Card Helpers ---
export function getRateCardDisplayName(item, lang = 'en') {
  if (!item) return '';
  if (typeof item.itemName === 'object' && item.itemName !== null) {
    return item.itemName[lang] || item.itemName.en || '';
  }
  return item.itemName || item.name || '';
}

export function normalizeRateCard(doc) {
  if (!doc) return null;
  const itemName =
    typeof doc.itemName === 'object' && doc.itemName !== null
      ? {
          en: doc.itemName.en || '',
          as: doc.itemName.as || '',
          hi: doc.itemName.hi || '',
          bn: doc.itemName.bn || '',
          bho: doc.itemName.bho || '',
        }
      : { en: doc.itemName || doc.name || '', as: '', hi: '', bn: '', bho: '' };

  const fixedPrice = Number(doc.fixedPrice ?? doc.price ?? doc.pricePerUnit ?? 0);
  const condition = doc.condition || 'standard';
  const category = doc.category || 'Paper';
  const isAvailable = doc.isAvailable !== undefined ? Boolean(doc.isAvailable) : !doc.outOfService;
  const isAppliance =
    condition === 'working' ||
    condition === 'non-working' ||
    category === 'Appliances/E-Waste';

  return {
    ...doc,
    _id: doc._id || doc.id,
    itemName,
    name: itemName.en,
    category,
    unit: doc.unit || (isAppliance ? 'piece' : 'kg'),
    condition,
    fixedPrice,
    price: fixedPrice,
    isAvailable,
    outOfService: !isAvailable,
    isAppliance,
  };
}

export function groupApplianceRateCards(items = []) {
  const map = new Map();
  items.forEach((raw) => {
    const item = normalizeRateCard(raw);
    if (!item) return;
    const key = (item.itemName?.en || item._id).toLowerCase().trim();
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: item.itemName.en,
        itemName: item.itemName,
        category: item.category,
        unit: item.unit,
        working: null,
        nonWorking: null,
      });
    }
    const group = map.get(key);
    if (item.condition === 'non-working') {
      group.nonWorking = item;
    } else if (item.condition === 'working') {
      group.working = item;
    } else if (!group.working) {
      group.working = item;
    }
  });
  return Array.from(map.values());
}

// --- Zones, Availability & Pause Controls ---
export async function fetchZones(city) {
  if (!isLiveApi) {
    if (!city) return [...(SERVICE_ZONES.Guwahati || []), ...(SERVICE_ZONES.Patna || [])];
    return SERVICE_ZONES[city] || [];
  }
  const qs = city ? `?city=${encodeURIComponent(city)}` : '';
  const res = await request(`/zones${qs}`);
  return res?.data?.zones || res?.data || [];
}

export async function lookupZoneByPincode(pincode) {
  if (!isLiveApi) {
    const allZones = [...(SERVICE_ZONES.Guwahati || []), ...(SERVICE_ZONES.Patna || [])];
    const match = allZones.find((z) => z.pincodes.includes(pincode.trim()));
    if (!match) {
      const err = new Error('Sorry, this pincode is not serviceable yet');
      err.response = { status: 404, data: { serviceable: false, zone: null } };
      throw err;
    }
    return {
      ...match,
      name: match.zoneName,
      serviceable: !match.isPaused,
    };
  }
  const res = await request(`/zones/lookup?pincode=${encodeURIComponent(pincode)}`);
  const zone = res?.data?.zone || null;
  const serviceable = res?.data?.serviceable ?? (zone ? !zone.isPaused : false);
  if (!zone) return null;
  return {
    ...zone,
    name: zone.zoneName,
    serviceable,
  };
}

export async function fetchZoneAvailability(zoneId, date) {
  if (!isLiveApi) {
    return [
      { window: '10:00 AM - 1:00 PM', available: true, bookedCount: 2, maxCapacity: 10 },
      { window: '2:00 PM - 5:00 PM', available: true, bookedCount: 1, maxCapacity: 10 },
    ];
  }
  const res = await request(
    `/zones/${encodeURIComponent(zoneId)}/availability?date=${encodeURIComponent(date)}`
  );
  return res?.data?.slots || res?.data || [];
}

export async function pauseZone(zoneId, { isPaused, rescheduleToDate } = {}) {
  const payload = { isPaused: Boolean(isPaused) };
  if (isPaused && rescheduleToDate) {
    payload.rescheduleToDate = rescheduleToDate;
  }
  const res = await request(`/zones/${encodeURIComponent(zoneId)}/pause`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res?.data?.zone || res?.data;
}

// --- Rate Cards (with Stale-While-Revalidate localStorage cache) ---
const RATE_CACHE_PREFIX = 'kabaduncle_rates_';

export function getFallbackRateCards(city) {
  const rawList = city
    ? SCRAP_RATES[city] || SCRAP_RATES.Guwahati
    : [...(SCRAP_RATES.Guwahati || []), ...(SCRAP_RATES.Patna || [])];
  return rawList.map(normalizeRateCard);
}

export function getCachedRateCards(city) {
  if (!city) return null;
  try {
    const raw = localStorage.getItem(`${RATE_CACHE_PREFIX}${city}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed) ? parsed : parsed?.items;
    if (Array.isArray(items) && items.length > 0) {
      return items.map(normalizeRateCard);
    }
  } catch {
    // ignore storage/parse errors
  }
  return null;
}

export function setCachedRateCards(city, items) {
  if (!city || !Array.isArray(items) || items.length === 0) return;
  try {
    localStorage.setItem(
      `${RATE_CACHE_PREFIX}${city}`,
      JSON.stringify({ updatedAt: Date.now(), items })
    );
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchRateCards(city, { includeUnavailable = false } = {}) {
  if (!isLiveApi) {
    return getFallbackRateCards(city);
  }
  const params = new URLSearchParams();
  if (city) params.set('city', city);
  if (includeUnavailable) params.set('includeUnavailable', 'true');
  const qs = params.toString();
  const res = await request(`/rate-cards${qs ? `?${qs}` : ''}`);
  const list = res?.data?.rateCards || res?.data || [];
  const normalized = Array.isArray(list) ? list.map(normalizeRateCard) : [];
  if (city && !includeUnavailable && normalized.length > 0) {
    setCachedRateCards(city, normalized);
  }
  return normalized;
}

export async function createRateCard(fields) {
  const res = await request('/rate-cards', {
    method: 'POST',
    body: JSON.stringify(fields),
  });
  return normalizeRateCard(res?.data?.rateCard || res?.data);
}

export async function updateRateCard(rateId, fields) {
  const res = await request(`/rate-cards/${encodeURIComponent(rateId)}`, {
    method: 'PATCH',
    body: JSON.stringify(fields),
  });
  return normalizeRateCard(res?.data?.rateCard || res?.data);
}

// --- Customer Bookings & Summary (Day 8) ---
export async function createBooking(formData) {
  const res = await request('/bookings', {
    method: 'POST',
    body: formData,
  });
  return normalizeBooking(res?.data?.booking || res?.data);
}

export async function fetchMyBookings(view = 'active') {
  const qs = view ? `?view=${encodeURIComponent(view)}` : '';
  const res = await request(`/bookings/my${qs}`);
  const list = res?.data?.bookings || res?.data || [];
  return list.map(normalizeBooking);
}

export async function fetchMySummary() {
  const res = await request('/bookings/my/summary');
  return (
    res?.data?.summary ||
    res?.data || {
      activePickups: 0,
      completedPickups: 0,
      totalMoneyEarned: 0,
      totalKgRecycled: 0,
      estimatedCo2SavedKg: 0,
    }
  );
}

export async function fetchBookingById(bookingId) {
  const res = await request(`/bookings/${encodeURIComponent(bookingId)}`);
  return normalizeBooking(res?.data?.booking || res?.data);
}

export async function fetchBookingReceipt(bookingId) {
  const res = await request(`/bookings/${encodeURIComponent(bookingId)}/receipt`);
  return res?.data?.receipt || res?.data || res;
}

export async function fetchBookings(params = {}) {
  if (params.scope === 'admin') return fetchAdminBookings(params);
  return fetchMyBookings(params.view || 'active');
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

// --- Admin Operations (Day 9) ---
export async function fetchAdminBookings(params = {}) {
  const clean = Object.fromEntries(
    Object.entries(params).filter(([k, v]) => k !== 'scope' && v && v !== 'All')
  );
  const qs = new URLSearchParams(clean).toString();
  const res = await request(`/admin/bookings${qs ? `?${qs}` : ''}`);
  const list = res?.data?.bookings || res?.data || [];
  return list.map(normalizeBooking);
}

export async function verifyAdminBooking(bookingId, outcome) {
  const res = await request(`/admin/bookings/${encodeURIComponent(bookingId)}/verify`, {
    method: 'PATCH',
    body: JSON.stringify({ outcome }),
  });
  return normalizeBooking(res?.data?.booking || res?.data);
}

export async function fetchAdminPartners() {
  const res = await request('/admin/partners');
  return res?.data?.partners || res?.data || [];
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

// Add under Admin Operations in frontend/src/lib/api.js
export async function fetchAdminAnalytics() {
  const res = await request('/admin/analytics');
  return res?.data || res;
}

// --- Partner Pickups ---
export async function fetchPartnerPickups() {
  const res = await request('/partner/pickups');
  const list = res?.data?.pickups || res?.data?.bookings || res?.data || [];
  return list.map(normalizeBooking);
}

// Replace submitPartnerPickup in frontend/src/lib/api.js
export async function submitPartnerPickup(
  bookingId,
  { actualItems, scaleProofPhoto, deductionPhotos = [] }
) {
  const formData = new FormData();
  formData.append('actualItems', JSON.stringify(actualItems));
  if (scaleProofPhoto) {
    formData.append('scaleProofPhoto', scaleProofPhoto);
  }
  deductionPhotos.forEach((file) => {
    formData.append('deductionPhotos', file);
  });

  const res = await request(`/partner/pickups/${encodeURIComponent(bookingId)}/submit`, {
    method: 'POST',
    body: formData,
  });

  const payload = res?.data || res;
  return {
    booking: normalizeBooking(payload?.booking || payload),
    settlement: payload?.settlement || null,
    adminQRCode: payload?.adminQRCode || null,
  };
}



// --- QR Code Management ---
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