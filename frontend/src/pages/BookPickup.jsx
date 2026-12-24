import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  Package,
  Camera,
  X,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  fetchRateCards,
  lookupZoneByPincode,
  fetchZoneAvailability,
  createBooking,
} from '../lib/api';

const CITY_PINCODES = {
  Guwahati: [
    { pincode: '781009', area: 'Bharalumukh / Kumarpara' },
    { pincode: '781001', area: 'Athgaon / Panbazar' },
    { pincode: '781005', area: 'Ananda Nagar / GS Road' },
    { pincode: '781024', area: 'Zoo Road / Ambikagirinagar' },
  ],
  Patna: [
    { pincode: '800001', area: 'Boring Road / Fraser Road' },
    { pincode: '800020', area: 'Kankarbagh / Hanuman Nagar' },
    { pincode: '800002', area: 'Anisabad' },
    { pincode: '800025', area: 'Bailey Road / AG Colony' },
  ],
};

function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export default function BookPickup() {
  const { city } = useOutletContext();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { user } = useAuth();
const [customerName, setCustomerName] = useState(user?.name || '');
const [customerPhone, setCustomerPhone] = useState(
  (user?.phone || '').replace(/^\+91/, '')
);

  // Step 1: Rate card items + quantities + appliance File uploads
  const [rateCards, setRateCards] = useState([]);
  const [loadingRates, setLoadingRates] = useState(true);
  const [quantities, setQuantities] = useState({}); // { [rateCardId]: number }
  const [applianceFiles, setApplianceFiles] = useState({}); // { [rateCardId]: [{ file, preview }] }

  // Step 2: Pincode -> Zone lookup -> Date -> Availability slots
  const pincodeOptions = CITY_PINCODES[city] || CITY_PINCODES.Guwahati;
  const [pincode, setPincode] = useState(pincodeOptions[0].pincode);
  const [resolvedZone, setResolvedZone] = useState(null);
  const [loadingZone, setLoadingZone] = useState(false);

  const [date, setDate] = useState(getTomorrowIso);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');

  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');

  // Load rate cards for active city
  useEffect(() => {
    let active = true;
    setLoadingRates(true);
    setError('');
    setQuantities({});
    setApplianceFiles({});
    setPincode((CITY_PINCODES[city] || CITY_PINCODES.Guwahati)[0].pincode);

    fetchRateCards(city)
      .then((items) => {
        if (active) setRateCards(Array.isArray(items) ? items : []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || err.message);
      })
      .finally(() => {
        if (active) setLoadingRates(false);
      });

    return () => {
      active = false;
    };
  }, [city]);

  // Pincode -> Zone lookup
  useEffect(() => {
    if (!pincode || pincode.length !== 6) {
      setResolvedZone(null);
      return;
    }
    let active = true;
    setLoadingZone(true);
    setError('');

    lookupZoneByPincode(pincode)
      .then((zoneObj) => {
        if (active) setResolvedZone(zoneObj);
      })
      .catch((err) => {
        if (active) {
          setResolvedZone(null);
          setError(err.response?.data?.message || err.message || 'Pincode is currently out of service.');
        }
      })
      .finally(() => {
        if (active) setLoadingZone(false);
      });

    return () => {
      active = false;
    };
  }, [pincode]);

  // Zone + Date -> Live Slot Availability
  const zoneId = resolvedZone?._id || resolvedZone?.id;
  useEffect(() => {
    if (!zoneId || !date) {
      setSlots([]);
      setSelectedSlot('');
      return;
    }
    let active = true;
    setLoadingSlots(true);
    setSelectedSlot('');
    setError('');

    fetchZoneAvailability(zoneId, date)
      .then((slotList) => {
        if (!active) return;
        const normalized = Array.isArray(slotList) ? slotList : [];
        setSlots(normalized);
        const firstOpen = normalized.find((s) => s.available !== false && s.remaining !== 0);
        if (firstOpen) setSelectedSlot(firstOpen.window || firstOpen);
      })
      .catch((err) => {
        if (active) {
          setSlots([]);
          setError(err.response?.data?.message || err.message);
        }
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [zoneId, date]);

  const setItemQty = (id, rawVal) => {
    const qty = Math.max(0, Number(rawVal) || 0);
    setQuantities((prev) => {
      if (qty === 0) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: qty };
    });
  };

  const handlePhotoSelect = (itemId, itemName, e) => {
    setError('');
    const files = Array.from(e.target.files || []);
    const existing = applianceFiles[itemId] || [];

    if (existing.length + files.length > 2) {
      setError(`Maximum 2 photos allowed for ${itemName}.`);
      e.target.value = '';
      return;
    }

    const added = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setError(`"${file.name}" is larger than 5 MB.`);
        e.target.value = '';
        return;
      }
      added.push({ file, preview: URL.createObjectURL(file) });
    }

    setApplianceFiles((prev) => ({
      ...prev,
      [itemId]: [...(prev[itemId] || []), ...added].slice(0, 2),
    }));
    e.target.value = '';
  };

  const removePhoto = (itemId, index) => {
    setApplianceFiles((prev) => {
      const target = prev[itemId]?.[index];
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return {
        ...prev,
        [itemId]: (prev[itemId] || []).filter((_, i) => i !== index),
      };
    });
  };

  const selectedItems = rateCards
    .filter((item) => {
      const id = item._id || item.id;
      return (quantities[id] || 0) > 0;
    })
    .map((item) => {
      const id = item._id || item.id;
      return {
        rateCardId: id,
        name: item.name,
        category: item.category,
        unit: item.unit || 'kg',
        quantity: quantities[id],
        isAppliance:
          Boolean(item.isAppliance) ||
          String(item.category || '').toLowerCase().includes('appliance'),
      };
    });

  const handleNext = () => {
    setError('');
    if (step === 1) {
      if (selectedItems.length === 0) {
        setError('Enter an estimated quantity for at least one scrap item.');
        return;
      }
      setStep(2);
    } else if (step === 2) {

      if (customerName.trim().length < 2) {
  setError('Enter your name for the pickup partner.');
  return;
}
if (!/^\d{10}$/.test(customerPhone.trim())) {
  setError('Enter a valid 10-digit mobile number.');
  return;
}
      if (!resolvedZone) {
        setError('Enter a serviceable pincode before continuing.');
        return;
      }
      if (!selectedSlot) {
        setError('Select an available time slot for this date.');
        return;
      }

      if (address.trim().length < 8) {
        setError('Enter your complete house/flat number and street address.');
        return;
      }
      if (landmark.trim().length < 3) {
        setError('Enter a nearby landmark for our pickup partner.');
        return;
      }
      setStep(3);
    }
  };
const handleSubmit = async () => {
  setError('');
  setSubmitting(true);

  try {
    const estimatedItems = selectedItems.map(({ rateCardId, quantity }) => ({
      rateCardId,
      quantity,
    }));

    const fullAddress = landmark.trim()
      ? `${address.trim()} (Landmark: ${landmark.trim()})`
      : address.trim();

    const formData = new FormData();
    formData.append('customerName', customerName.trim());
    formData.append('customerPhone', customerPhone.trim());
    formData.append('pincode', pincode);
    formData.append('zoneId', zoneId);
    formData.append('slotDate', date);
    formData.append('slotWindow', selectedSlot);
    formData.append('address', fullAddress);
    formData.append('estimatedItems', JSON.stringify(estimatedItems));

    selectedItems.forEach((item) => {
      if (item.isAppliance) {
        const files = (applianceFiles[item.rateCardId] || []).slice(0, 2);
        files.forEach(({ file }) => {
          formData.append('appliancePhotos', file);
        });
      }
    });

    const created = await createBooking(formData);
    navigate('/dashboard', { state: { newBookingId: created.id || created._id } });
  } catch (err) {
    setError(err.response?.data?.message || err.message || 'Booking submission failed.');
  } finally {
    setSubmitting(false);
  }
};

  return (
    <div className="max-w-2xl mx-auto bg-surface border border-border-subtle rounded-card p-6 sm:p-8 shadow-xs space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Schedule a Doorstep Pickup</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Booking for <strong>{city}</strong> • Step {step} of 3
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {['1. Items & Photos', '2. Zone & Slot', '3. Review'].map((label, idx) => (
            <div
              key={label}
              className={`py-1.5 px-2 rounded-btn text-center text-xs font-semibold border ${
                step >= idx + 1
                  ? 'bg-brand-50 text-brand-700 border-brand-600'
                  : 'bg-surface-muted text-ink-muted border-border-subtle'
              }`}
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-btn bg-red-50 border border-red-200 text-xs text-status-cancelled flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: ITEMS (rateCardId + quantity) & APPLIANCE PHOTOS */}
      {step === 1 && (
        <div className="space-y-4">
          <label className="flex items-center gap-1.5 text-sm font-semibold text-ink">
            <Package className="w-4 h-4 text-brand-600" /> Select Items & Estimated Quantity
          </label>

          {loadingRates ? (
            <div className="py-8 text-center text-xs text-ink-muted flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Loading {city} rate card...
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {rateCards
                .filter((item) => !item.outOfService && item.isAvailable !== false)
                .map((item) => {
                  const id = item._id || item.id;
                  const qty = quantities[id] || 0;
                  const isAppliance =
                    Boolean(item.isAppliance) ||
                    String(item.category || '').toLowerCase().includes('appliance');
                  const photos = applianceFiles[id] || [];

                  return (
                    <div
                      key={id}
                      className={`p-3 rounded-btn border transition-colors ${
                        qty > 0
                          ? 'bg-brand-50/40 border-brand-600'
                          : 'bg-surface-muted border-border-subtle'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-ink">{item.name}</p>
                          <p className="text-[11px] text-ink-muted">
                            {item.category} • ₹{item.price ?? item.pricePerUnit ?? item.workingPrice}/
                            {item.unit || 'kg'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            step={isAppliance ? '1' : '0.5'}
                            placeholder="0"
                            value={qty || ''}
                            onChange={(e) => setItemQty(id, e.target.value)}
                            className="w-20 px-2.5 py-1.5 text-sm text-right bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                          />
                          <span className="text-xs text-ink-muted w-10">{item.unit || 'kg'}</span>
                        </div>
                      </div>

                      {/* Appliance photo uploader (max 2 per appliance) */}
                      {isAppliance && qty > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-border-subtle space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-ink-muted">
                              Appliance Photos ({photos.length}/2)
                            </span>
                            {photos.length < 2 && (
                              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-btn bg-surface border border-brand-600 text-brand-700 text-xs font-medium cursor-pointer">
                                <Camera className="w-3.5 h-3.5" /> Add Photo
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  onChange={(e) => handlePhotoSelect(id, item.name, e)}
                                  className="hidden"
                                />
                              </label>
                            )}
                          </div>

                          {photos.length > 0 && (
                            <div className="flex gap-2">
                              {photos.map((p, idx) => (
                                <div key={idx} className="relative">
                                  <img
                                    src={p.preview}
                                    alt={`${item.name} ${idx + 1}`}
                                    className="w-14 h-14 object-cover rounded-btn border border-border-subtle"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => removePhoto(id, idx)}
                                    className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-red-600 text-white cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* STEP 2: PINCODE -> ZONE -> DATE -> AVAILABILITY SLOTS -> ADDRESS */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-sm font-semibold text-ink mb-1.5">
                <MapPin className="w-4 h-4 text-brand-600" /> Pincode ({city})
              </label>
              <select
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
              >
                {pincodeOptions.map((p) => (
                  <option key={p.pincode} value={p.pincode}>
                    {p.pincode} — {p.area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">Resolved Zone</label>
              <div className="px-3 py-2.5 text-sm rounded-btn bg-surface-muted border border-border-subtle text-ink flex items-center justify-between">
                {loadingZone ? (
                  <span className="text-xs text-ink-muted">Checking pincode...</span>
                ) : resolvedZone ? (
                  <span className="font-medium text-brand-700">
                    {resolvedZone.name} {resolvedZone.days ? `(${resolvedZone.days})` : ''}
                  </span>
                ) : (
                  <span className="text-xs text-status-cancelled">Not serviceable</span>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-ink mb-1.5">
              <Calendar className="w-4 h-4 text-brand-600" /> Pickup Date
            </label>
            <input
              type="date"
              value={date}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setDate(e.target.value)}
              className="w-full sm:w-56 px-3 py-2 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-ink mb-2">
              <Clock className="w-4 h-4 text-brand-600" /> Available Time Slots
            </label>
            {loadingSlots ? (
              <p className="text-xs text-ink-muted">Checking slot availability...</p>
            ) : slots.length === 0 ? (
              <p className="text-xs text-status-cancelled">
                No slots available on this date for this zone. Try another date.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {slots.map((s) => {
                  const win = typeof s === 'string' ? s : s.window;
                  const disabled = s.available === false || s.remaining === 0;
                  return (
                    <button
                      key={win}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedSlot(win)}
                      className={`py-2 px-3 rounded-btn text-xs font-medium border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        selectedSlot === win
                          ? 'bg-brand-50 text-brand-700 border-brand-600'
                          : 'bg-surface text-ink-muted border-border-subtle hover:text-ink'
                      }`}
                    >
                      {win}
                      {disabled ? ' (Full)' : ''}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
  <div>
    <label className="block text-sm font-semibold text-ink mb-1">Customer Name</label>
    <input
      type="text"
      value={customerName}
      onChange={(e) => setCustomerName(e.target.value)}
      placeholder="Your full name"
      className="w-full px-3 py-2 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
    />
  </div>
  <div>
    <label className="block text-sm font-semibold text-ink mb-1">Mobile Number</label>
    <input
      type="tel"
      maxLength={10}
      value={customerPhone}
      onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ''))}
      placeholder="10-digit mobile number"
      className="w-full px-3 py-2 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
    />
  </div>
</div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">
                Complete Address (House / Flat No., Street)
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Flat 3B, Shanti Residency, AT Road"
                className="w-full px-3 py-2 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Nearby Landmark</label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Opposite Bharalumukh Police Station"
                className="w-full px-3 py-2 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">
                Notes <span className="text-xs font-normal text-ink-muted">(Optional)</span>
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="2nd floor without lift, call on arrival"
                className="w-full px-3 py-2 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: REVIEW & SUBMIT */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="p-4 rounded-card bg-surface-muted border border-border-subtle space-y-2 text-xs">
            <h2 className="text-sm font-bold text-ink">Booking Summary</h2>
            <div className="flex justify-between gap-4">
              <span className="text-ink-muted">Zone / Pincode</span>
              <span className="font-semibold text-ink">
                {resolvedZone?.name} ({pincode}, {city})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-muted">Date & Slot</span>
              <span className="font-semibold text-ink">
                {date} • {selectedSlot}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-muted">Address</span>
              <span className="font-medium text-ink text-right">
                {address} (Near {landmark})
              </span>
            </div>
            <div className="pt-2 border-t border-border-subtle space-y-1">
              <p className="font-semibold text-ink">Estimated Items:</p>
              {selectedItems.map((i) => (
                <div key={i.rateCardId} className="flex justify-between text-ink-muted">
                  <span>{i.name}</span>
                  <span>
                    {i.quantity} {i.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-btn bg-brand-50 border border-brand-100 text-xs text-brand-700">
            Today&apos;s {city} rates will be locked on the server when you confirm.
          </div>
        </div>
      )}

      {/* Footer Nav */}
      <div className="pt-2 border-t border-border-subtle flex items-center justify-between gap-3">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep((s) => s - 1);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-btn border border-border-subtle text-sm font-medium text-ink hover:bg-surface-muted cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 cursor-pointer"
          >
            Next <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Submitting...' : 'Confirm Pickup Booking'}
          </button>
        )}
      </div>
    </div>
  );
}