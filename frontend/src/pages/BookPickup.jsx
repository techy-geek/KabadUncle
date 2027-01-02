import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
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
  ShieldCheck,
  Info,
  Minus,
  Plus,
} from 'lucide-react';
import {
  fetchRateCards,
  fetchZones,
  lookupZoneByPincode,
  fetchZoneAvailability,
  createBooking,
} from '../lib/api';

function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export default function BookPickup() {
  const { city } = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(
    (user?.phone || '').replace(/^\+91/, '').replace(/\D/g, '').slice(-10)
  );

  // Step 1: Live rate cards + quantities + appliance File uploads
  const [rateCards, setRateCards] = useState([]);
  const [loadingRates, setLoadingRates] = useState(true);
  const [quantities, setQuantities] = useState({});
  const [applianceFiles, setApplianceFiles] = useState({});

  // Step 2: Live zones -> pincode options -> lookup -> availability slots
  const [cityZones, setCityZones] = useState([]);
  const [loadingCityZones, setLoadingCityZones] = useState(true);
  const [pincode, setPincode] = useState('');
  const [resolvedZone, setResolvedZone] = useState(null);
  const [loadingZone, setLoadingZone] = useState(false);

  const [date, setDate] = useState(getTomorrowIso);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');

  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');

  // Keep user name/phone synced if auth loads late
  useEffect(() => {
    if (!customerName && user?.name) setCustomerName(user.name);
    if (!customerPhone && user?.phone) {
      setCustomerPhone(user.phone.replace(/^\+91/, '').replace(/\D/g, '').slice(-10));
    }
  }, [user, customerName, customerPhone]);

  // Load live rate cards for active city (preserving prefillItems from Home/RateCard calculator)
  useEffect(() => {
    let active = true;
    setLoadingRates(true);
    setError('');
    const prefill = location.state?.prefillItems;
    if (prefill && typeof prefill === 'object') {
      setQuantities(prefill);
    } else {
      setQuantities({});
    }
    setApplianceFiles({});

    fetchRateCards(city)
      .then((items) => {
        if (active) setRateCards(Array.isArray(items) ? items : []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || err.message || 'Failed to load rates.');
      })
      .finally(() => {
        if (active) setLoadingRates(false);
      });

    return () => {
      active = false;
    };
  }, [city, location.state]);

  // Drive pincode options dynamically from live GET /zones?city=
  useEffect(() => {
    let active = true;
    setLoadingCityZones(true);

    fetchZones(city)
      .then((list) => {
        if (!active) return;
        const zoneArr = Array.isArray(list) ? list : [];
        setCityZones(zoneArr);
        const firstActiveZone = zoneArr.find((z) => !z.isPaused && z.pincodes?.length);
        const firstZone = firstActiveZone || zoneArr.find((z) => z.pincodes?.length);
        setPincode(firstZone?.pincodes?.[0] || '');
      })
      .catch(() => {
        if (active) {
          setCityZones([]);
          setPincode('');
        }
      })
      .finally(() => {
        if (active) setLoadingCityZones(false);
      });

    return () => {
      active = false;
    };
  }, [city]);

  const pincodeOptions = useMemo(() => {
    const out = [];
    cityZones.forEach((z) => {
      (z.pincodes || []).forEach((pin) => {
        out.push({
          pincode: pin,
          zoneName: z.zoneName || z.name || city,
          isPaused: Boolean(z.isPaused),
        });
      });
    });
    return out;
  }, [cityZones, city]);

  // Pincode -> GET /zones/lookup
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
        if (!active) return;
        setResolvedZone(zoneObj);
        if (zoneObj && (zoneObj.serviceable === false || zoneObj.isPaused)) {
          setError(
            `${zoneObj.zoneName || zoneObj.name || 'This zone'} is temporarily paused. Please choose another pincode or try again later.`
          );
        }
      })
      .catch((err) => {
        if (active) {
          setResolvedZone(null);
          setError(
            err.response?.data?.message || err.message || 'Pincode is currently out of service.'
          );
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
  const zonePaused = Boolean(resolvedZone?.serviceable === false || resolvedZone?.isPaused);

  useEffect(() => {
    if (!zoneId || !date || zonePaused) {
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
  }, [zoneId, date, zonePaused]);

  const setItemQty = (id, rawVal) => {
    const qty = Math.max(0, Number(rawVal) || 0);
    setQuantities((prev) => {
      if (qty === 0) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: Number(qty.toFixed(1)) };
    });
  };

  const adjustQty = (id, delta) => {
    const current = Number(quantities[id] || 0);
    setItemQty(id, Math.max(0, current + delta));
  };

  const handlePhotoSelect = (itemId, itemName, maxQty, e) => {
    setError('');
    const files = Array.from(e.target.files || []);
    const existing = applianceFiles[itemId] || [];
    const maxForItem = Math.max(2, Math.floor(Number(maxQty || 1) * 2));

    if (existing.length + files.length > maxForItem) {
      setError(`Maximum ${maxForItem} photo(s) allowed for ${itemName} (2 per unit).`);
      e.target.value = '';
      return;
    }

    const added = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        setError(`"${file.name}" is not a valid image file.`);
        e.target.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(`"${file.name}" exceeds the 5 MB limit.`);
        e.target.value = '';
        return;
      }
      added.push({ file, preview: URL.createObjectURL(file) });
    }

    setApplianceFiles((prev) => ({
      ...prev,
      [itemId]: [...(prev[itemId] || []), ...added].slice(0, maxForItem),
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

  const selectedItems = useMemo(
    () =>
      rateCards
        .filter((item) => (quantities[item._id || item.id] || 0) > 0)
        .map((item) => {
          const id = item._id || item.id;
          const unitPrice = Number(item.fixedPrice ?? item.price ?? 0);
          const qty = Number(quantities[id]);
          return {
            rateCardId: id,
            name: item.itemName?.en || item.name,
            category: item.category,
            condition: item.condition,
            unit: item.unit || 'kg',
            unitPrice,
            quantity: qty,
            lineTotal: Number((unitPrice * qty).toFixed(2)),
            isAppliance:
              Boolean(item.isAppliance) ||
              item.category === 'Appliances/E-Waste',
          };
        }),
    [rateCards, quantities]
  );

  const estimatedGross = selectedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const feeApplies = estimatedGross > 0 && estimatedGross < 150;
  const estimatedNet = Number((estimatedGross - (feeApplies ? 50 : 0)).toFixed(2));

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
        setError('Select a serviceable pincode before continuing.');
        return;
      }
      if (zonePaused) {
        setError('This zone is temporarily paused and cannot accept new bookings right now.');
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
          const maxForItem = Math.floor(item.quantity * 2);
          const files = (applianceFiles[item.rateCardId] || []).slice(0, maxForItem);
          files.forEach(({ file }) => {
            formData.append('appliancePhotos', file);
          });
        }
      });

      const created = await createBooking(formData);
      navigate('/dashboard', { state: { newBookingId: created.bookingCode || created.id } });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Booking submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const stepsMeta = [
    { id: 1, title: 'Items & Photos', icon: Package },
    { id: 2, title: 'Zone & Slot', icon: MapPin },
    { id: 3, title: 'Review & Book', icon: ShieldCheck },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Page Header & Policy Callout */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Doorstep Pickup • {city}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-0.5">
            Schedule Your Pickup
          </h1>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-[11px] font-semibold text-brand-700 self-start sm:self-auto">
          <Info className="w-3.5 h-3.5 shrink-0" />
          Max 3 active bookings per account
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-surface border border-border-subtle rounded-3xl p-5 sm:p-8 shadow-sm space-y-6">
        {/* Modern 3-Step Stepper */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {stepsMeta.map(({ id, title, icon: Icon }) => {
            const active = step === id;
            const done = step > id;
            return (
              <div
                key={id}
                className={`p-3 rounded-2xl border flex items-center gap-2.5 transition-all ${
                  active
                    ? 'bg-brand-50 border-brand-600 text-brand-800 shadow-xs'
                    : done
                      ? 'bg-brand-600 border-brand-600 text-white'
                      : 'bg-surface-muted border-border-subtle text-ink-muted'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                    active
                      ? 'bg-brand-600 text-white'
                      : done
                        ? 'bg-white/20 text-white'
                        : 'bg-surface text-ink-muted border border-border-subtle'
                  }`}
                >
                  {done ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
                </span>
                <div className="min-w-0 hidden sm:block">
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${done ? 'text-brand-100' : ''}`}>
                    Step 0{id}
                  </p>
                  <p className="text-xs font-bold truncate">{title}</p>
                </div>
                <span className="text-[11px] font-bold sm:hidden truncate">{title.split(' ')[0]}</span>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-status-cancelled flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: ITEMS & APPLIANCE PHOTOS */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-sm font-bold text-ink flex items-center gap-1.5">
                <Package className="w-4 h-4 text-brand-600" /> Select Scrap Items & Quantities
              </p>
              <span className="text-[11px] text-ink-muted">
                Appliances: max 2 photos per unit (5 MB each)
              </span>
            </div>

            {loadingRates ? (
              <div className="py-12 text-center text-xs text-ink-muted flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Loading {city} rate card...
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[26rem] overflow-y-auto pr-1">
                {rateCards
                  .filter((item) => item.isAvailable !== false && !item.outOfService)
                  .map((item) => {
                    const id = item._id || item.id;
                    const qty = Number(quantities[id] || 0);
                    const isAppliance =
                      Boolean(item.isAppliance) || item.category === 'Appliances/E-Waste';
                    const photos = applianceFiles[id] || [];
                    const maxForItem = Math.max(2, Math.floor(qty * 2));

                    return (
                      <div
                        key={id}
                        className={`p-3.5 rounded-2xl border transition-all ${
                          qty > 0
                            ? 'bg-brand-50/35 border-brand-600 shadow-xs'
                            : 'bg-surface-muted border-border-subtle hover:border-border-strong'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-sm font-bold text-ink">
                                {item.itemName?.en || item.name}
                              </p>
                              {item.condition && item.condition !== 'standard' && (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    item.condition === 'working'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}
                                >
                                  {item.condition}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-ink-muted mt-0.5">
                              {item.category} •{' '}
                              <span className="font-semibold text-brand-700">
                                ₹{item.fixedPrice ?? item.price}
                              </span>{' '}
                              / {item.unit || 'kg'}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustQty(id, -1)}
                              disabled={qty === 0}
                              className="w-8 h-8 rounded-lg border border-border-subtle bg-surface flex items-center justify-center text-ink-secondary hover:bg-surface-muted disabled:opacity-35 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              min="0"
                              step={isAppliance ? '1' : '0.5'}
                              placeholder="0"
                              value={qty || ''}
                              onChange={(e) => setItemQty(id, e.target.value)}
                              className="w-16 px-2 py-1.5 text-sm font-bold text-center bg-surface border border-border-subtle rounded-lg outline-none focus:ring-2 focus:ring-brand-500 tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => adjustQty(id, 1)}
                              className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center hover:bg-brand-700 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-[11px] font-medium text-ink-muted w-9 text-right hidden sm:inline">
                              {item.unit || 'kg'}
                            </span>
                          </div>
                        </div>

                        {/* Appliance photo uploader (max 2 per unit, 5 MB each) */}
                        {isAppliance && qty > 0 && (
                          <div className="mt-3 pt-3 border-t border-border-subtle space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-ink-secondary">
                                Appliance Photos ({photos.length}/{maxForItem} • max 5 MB each)
                              </span>
                              {photos.length < maxForItem && (
                                <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-btn bg-surface border border-brand-600 text-brand-700 text-xs font-semibold cursor-pointer hover:bg-brand-50">
                                  <Camera className="w-3.5 h-3.5" /> Add Photo
                                  <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={(e) =>
                                      handlePhotoSelect(
                                        id,
                                        item.itemName?.en || item.name,
                                        qty,
                                        e
                                      )
                                    }
                                    className="hidden"
                                  />
                                </label>
                              )}
                            </div>

                            {photos.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {photos.map((p, idx) => (
                                  <div key={idx} className="relative">
                                    <img
                                      src={p.preview}
                                      alt={`${item.name} ${idx + 1}`}
                                      className="w-14 h-14 object-cover rounded-xl border border-border-subtle"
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

            {/* Live Mini Estimate Bar */}
            {selectedItems.length > 0 && (
              <div className="rounded-2xl bg-brand-50 border border-brand-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-brand-800">
                  {selectedItems.length} item(s) selected • Est. Gross: ₹{estimatedGross}
                </span>
                <span className="font-bold text-brand-900">
                  {feeApplies
                    ? `Est. Net: ₹${estimatedNet} (includes ₹50 fee below ₹150)`
                    : `Est. UPI Payout: ₹${estimatedNet} (FREE pickup)`}
                </span>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: DYNAMIC ZONE -> DATE -> SLOT -> CONTACT & ADDRESS */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-600" /> Pincode ({city})
                </label>
                {loadingCityZones ? (
                  <div className="px-3 py-2.5 text-xs text-ink-muted bg-surface-muted border border-border-subtle rounded-btn">
                    Loading live zones...
                  </div>
                ) : (
                  <select
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-medium bg-surface border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {pincodeOptions.length === 0 && (
                      <option value="">No active pincodes found</option>
                    )}
                    {pincodeOptions.map((opt) => (
                      <option key={`${opt.pincode}-${opt.zoneName}`} value={opt.pincode}>
                        {opt.pincode} — {opt.zoneName}
                        {opt.isPaused ? ' (Paused)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  Resolved Zone
                </label>
                <div className="px-3.5 py-2.5 text-sm rounded-btn bg-surface-muted border border-border-subtle flex items-center justify-between min-h-[42px]">
                  {loadingZone ? (
                    <span className="text-xs text-ink-muted">Checking pincode...</span>
                  ) : resolvedZone ? (
                    zonePaused ? (
                      <span className="text-xs font-bold text-status-cancelled">
                        {resolvedZone.zoneName || resolvedZone.name} (Paused)
                      </span>
                    ) : (
                      <span className="font-bold text-brand-700 text-xs sm:text-sm">
                        {resolvedZone.zoneName || resolvedZone.name}
                      </span>
                    )
                  ) : (
                    <span className="text-xs text-status-cancelled">Not serviceable</span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-brand-600" /> Pickup Date
                </label>
                <input
                  type="date"
                  value={date}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-surface border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  Active Days
                </label>
                <div className="px-3.5 py-2.5 text-xs font-medium text-ink-secondary bg-surface-muted border border-border-subtle rounded-btn min-h-[42px] flex items-center">
                  {Array.isArray(resolvedZone?.activeDays) && resolvedZone.activeDays.length > 0
                    ? resolvedZone.activeDays.map((d) => d.slice(0, 3)).join(', ')
                    : 'Select a serviceable zone'}
                </div>
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary mb-2">
                <Clock className="w-3.5 h-3.5 text-brand-600" /> Available Time Slots
              </label>
              {zonePaused ? (
                <p className="text-xs text-status-cancelled p-3 rounded-xl bg-red-50 border border-red-200">
                  Booking is disabled because this zone is temporarily paused.
                </p>
              ) : loadingSlots ? (
                <p className="text-xs text-ink-muted flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" /> Checking slot
                  capacity...
                </p>
              ) : slots.length === 0 ? (
                <p className="text-xs text-status-cancelled">
                  No slots available on this date for this zone. Try another active day.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {slots.map((s) => {
                    const win = typeof s === 'string' ? s : s.window;
                    const disabled = s.available === false || s.remaining === 0;
                    const bookedCount = s.bookedCount ?? 0;
                    const maxCap = s.maxCapacity;
                    return (
                      <button
                        key={win}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedSlot(win)}
                        className={`py-3 px-4 rounded-xl text-left border transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          selectedSlot === win
                            ? 'bg-brand-50 text-brand-800 border-brand-600 ring-1 ring-brand-500/20'
                            : 'bg-surface text-ink-secondary border-border-subtle hover:border-border-strong'
                        }`}
                      >
                        <p className="text-xs font-bold">{win}</p>
                        <p className="text-[11px] text-ink-muted mt-0.5">
                          {disabled
                            ? 'Unavailable / Full'
                            : maxCap
                              ? `${Math.max(0, maxCap - bookedCount)} slot(s) open`
                              : 'Available'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border-subtle">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  10-Digit Mobile
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  House / Flat & Street Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Flat 3B, ABC Apartment, Main Road"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
                  Nearby Landmark
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near State Bank / Water Tank"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: REVIEW & SUBMIT */}
        {step === 3 && (
          <div className="space-y-4 text-sm">
            <div className="p-4 sm:p-5 rounded-2xl bg-surface-muted border border-border-subtle space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-ink-muted">Customer</p>
                  <p className="font-bold text-ink mt-0.5">
                    {customerName} • {customerPhone}
                  </p>
                </div>
                <div>
                  <p className="text-ink-muted">Zone & Pincode</p>
                  <p className="font-bold text-ink mt-0.5">
                    {resolvedZone?.zoneName || resolvedZone?.name} ({pincode})
                  </p>
                </div>
                <div>
                  <p className="text-ink-muted">Date & Slot Window</p>
                  <p className="font-bold text-brand-700 mt-0.5">
                    {date} • {selectedSlot}
                  </p>
                </div>
                <div>
                  <p className="text-ink-muted">Address</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {address} (Landmark: {landmark})
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-border-subtle space-y-2">
                <p className="text-xs font-bold text-ink uppercase tracking-wider">
                  Estimated Items (Rate Locked on Submit)
                </p>
                {selectedItems.map((item) => (
                  <div
                    key={item.rateCardId}
                    className="flex items-center justify-between text-xs py-1"
                  >
                    <span className="text-ink-secondary font-medium">
                      {item.name}
                      {item.condition && item.condition !== 'standard' ? ` (${item.condition})` : ''}{' '}
                      × {item.quantity} {item.unit}
                      {item.isAppliance && (applianceFiles[item.rateCardId]?.length || 0) > 0 && (
                        <span className="ml-1.5 text-brand-700 font-semibold">
                          • {applianceFiles[item.rateCardId].length} photo(s)
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-ink">₹{item.lineTotal}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-border-subtle flex items-baseline justify-between">
                <span className="text-xs font-semibold text-ink-muted">
                  Estimated Payout {feeApplies ? '(₹50 doorstep fee applied)' : '(FREE pickup ≥ ₹150)'}
                </span>
                <span className="text-xl font-extrabold text-brand-700 tabular-nums">
                  ₹{estimatedNet}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
              Final payout is calculated by our server using your <strong>locked rates</strong> and
              calibrated digital scale weights at the doorstep.
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="pt-4 border-t border-border-subtle flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep((s) => s - 1);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-btn border border-border-strong text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <span />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={step === 2 && zonePaused}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-60 cursor-pointer shadow-xs"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Confirming...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Confirm Pickup Booking
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
