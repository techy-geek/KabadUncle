import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Calendar, Clock, MapPin, CheckCircle2, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchZones, createBooking } from '../lib/api';

const SCRAP_CATEGORIES = [
  'Paper & Books',
  'Plastic',
  'Iron & Metal',
  'Copper / Brass',
  'Large Appliances',
  'E-Waste',
];
const TIME_SLOTS = [
  '10:00 AM – 12:00 PM',
  '12:00 PM – 2:00 PM',
  '2:00 PM – 4:00 PM',
  '4:00 PM – 6:00 PM',
];

export default function BookPickup() {
  const { city } = useOutletContext();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [zones, setZones] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState(['Paper & Books']);
  const [zone, setZone] = useState('');
  const [date, setDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [slot, setSlot] = useState(TIME_SLOTS[0]);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchZones(city).then((data) => {
      if (active) {
        setZones(data);
        setZone(data[0]?.name || '');
      }
    });
    return () => {
      active = false;
    };
  }, [city]);

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (selectedCategories.length === 0) {
      setError('Select at least one scrap category.');
      return;
    }
    if (address.trim().length < 8) {
      setError('Enter your complete doorstep address (house/flat no., landmark).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createBooking({
        userId: user?.id || 'guest',
        city,
        zone: zone || zones[0]?.name || '',
        categories: selectedCategories,
        date,
        slot,
        address: address.trim(),
        notes: notes.trim(),
      });
      navigate('/dashboard', { state: { newBookingId: created.id || created._id } });
    } catch (err) {
      setError(err.message || 'Could not schedule pickup. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-surface border border-border-subtle rounded-card p-6 sm:p-8 shadow-xs">
      <h1 className="text-2xl font-bold text-ink">Schedule a Doorstep Pickup</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Booking for <strong>{city}</strong>. Switch cities in the top bar if needed.
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-btn bg-red-50 border border-red-200 text-xs text-status-cancelled">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Scrap Categories */}
        <div>
          <label className="flex items-center gap-1.5 text-sm font-semibold text-ink mb-2">
            <Package className="w-4 h-4 text-brand-600" /> What are you selling?
          </label>
          <div className="flex flex-wrap gap-2">
            {SCRAP_CATEGORIES.map((cat) => {
              const active = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-3.5 py-2 rounded-btn text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-surface-muted text-ink-muted border-border-subtle hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Zone & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-ink mb-1.5">
              <MapPin className="w-4 h-4 text-brand-600" /> Service Zone ({city})
            </label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
            >
              {zones.map((z) => (
                <option key={z.name} value={z.name}>
                  {z.name} ({z.days})
                </option>
              ))}
            </select>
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
              className="w-full px-3 py-2.5 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        {/* Time Slot */}
        <div>
          <label className="flex items-center gap-1.5 text-sm font-semibold text-ink mb-2">
            <Clock className="w-4 h-4 text-brand-600" /> Preferred Time Slot
          </label>
          <div className="grid grid-cols-2 gap-2">
            {TIME_SLOTS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSlot(t)}
                className={`py-2 px-3 rounded-btn text-xs font-medium border transition-colors cursor-pointer ${
                  slot === t
                    ? 'bg-brand-50 text-brand-700 border-brand-600'
                    : 'bg-surface text-ink-muted border-border-subtle hover:text-ink'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Address */}
        <div>
          <label className="block text-sm font-semibold text-ink mb-1.5">
            Pickup Address & Landmark
          </label>
          <textarea
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House/Flat No., Street, Nearby Landmark..."
            className="w-full px-3 py-2.5 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Optional Notes */}
        <div>
          <label className="block text-sm font-semibold text-ink mb-1.5">
            Notes for Partner <span className="text-xs font-normal text-ink-muted">(Optional)</span>
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., 2nd floor without lift, approx 15 kg newspapers"
            className="w-full px-3 py-2.5 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          {submitting ? 'Scheduling...' : 'Confirm Pickup Booking'}
        </button>
      </form>
    </div>
  );
}