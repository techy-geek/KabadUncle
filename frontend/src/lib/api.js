import { auth } from './firebase';
import { SCRAP_RATES, SERVICE_ZONES } from '../data/mockData';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, '') || '';
const BOOKINGS_KEY = 'scrap_bookings';
const RATES_KEY = 'scrap_rates_override';

export const isLiveApi = Boolean(API_BASE_URL);

async function request(path, options = {}) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || errBody.error || `Request failed (${res.status})`);
  }

  return res.status === 204 ? null : res.json();
}

function readBookings() {
  return JSON.parse(localStorage.getItem(BOOKINGS_KEY) || '[]');
}

function writeBookings(list) {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list));
}

export async function syncUserWithBackend(firebaseUser) {
  if (!isLiveApi) return null;

  const token = await firebaseUser.getIdToken();
  return request('/auth/sync', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      uid: firebaseUser.uid,
      name: firebaseUser.displayName || 'User',
      email: firebaseUser.email || null,
      phone: firebaseUser.phoneNumber || null,
    }),
  });
}

// Auth / Profile
export async function fetchCurrentProfile() {
  if (isLiveApi) return request('/auth/me');
  const u = auth.currentUser;
  return u
    ? { id: u.uid, name: u.displayName || 'User', email: u.email, phone: u.phoneNumber, role: 'customer' }
    : null;
}

// Zones & Rates
export async function fetchZones(city) {
  if (isLiveApi) return request(`/zones?city=${encodeURIComponent(city)}`);
  return SERVICE_ZONES[city] || [];
}

export async function fetchRates(city) {
  if (isLiveApi) return request(`/rates?city=${encodeURIComponent(city)}`);
  const overrides = JSON.parse(localStorage.getItem(RATES_KEY) || '{}');
  return overrides[city] || SCRAP_RATES[city] || SCRAP_RATES.Guwahati;
}

export async function updateCityRates(city, updatedCityRates) {
  if (isLiveApi) {
    return request(`/rates/${encodeURIComponent(city)}`, {
      method: 'PUT',
      body: JSON.stringify(updatedCityRates),
    });
  }
  const overrides = JSON.parse(localStorage.getItem(RATES_KEY) || '{}');
  overrides[city] = updatedCityRates;
  localStorage.setItem(RATES_KEY, JSON.stringify(overrides));
  return updatedCityRates;
}

// Bookings
export async function fetchBookings(params = {}) {
  if (isLiveApi) {
    const qs = new URLSearchParams(params).toString();
    return request(`/bookings${qs ? `?${qs}` : ''}`);
  }
  const all = readBookings();
  return all.filter((b) => {
    if (params.status && params.status !== 'All' && b.status !== params.status) return false;
    if (params.city && b.city !== params.city) return false;
    return true;
  });
}

export async function createBooking(payload) {
  if (isLiveApi) {
    return request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  const newBooking = {
    id: 'BK-' + Math.floor(100000 + Math.random() * 900000),
    status: 'Pending',
    estimatedPayout: null,
    createdAt: new Date().toISOString(),
    ...payload,
  };
  writeBookings([newBooking, ...readBookings()]);
  return newBooking;
}

export async function cancelBooking(id) {
  if (isLiveApi) {
    return request(`/bookings/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' });
  }
  const updated = readBookings().map((b) => (b.id === id ? { ...b, status: 'Cancelled' } : b));
  writeBookings(updated);
  return updated.find((b) => b.id === id);
}

export async function assignPartner(id, partnerName = 'Partner Bhaiya') {
  if (isLiveApi) {
    return request(`/bookings/${encodeURIComponent(id)}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ partnerName }),
    });
  }
  const updated = readBookings().map((b) =>
    b.id === id ? { ...b, status: 'Assigned', partnerName } : b
  );
  writeBookings(updated);
  return updated.find((b) => b.id === id);
}

export async function completeBooking(id, { measuredWeight, finalPayout, scaleProofPhoto = '' }) {
  if (isLiveApi) {
    return request(`/bookings/${encodeURIComponent(id)}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({ measuredWeight, finalPayout, scaleProofPhoto }),
    });
  }
  const updated = readBookings().map((b) =>
    b.id === id
      ? {
          ...b,
          status: 'Completed',
          measuredWeight,
          finalPayout,
          scaleProofPhoto,
          completedAt: new Date().toISOString(),
        }
      : b
  );
  writeBookings(updated);
  return updated.find((b) => b.id === id);
}