import { AlertCircle, ArrowRight, Ban, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { fetchRateCards } from '../lib/api';

const CATEGORIES = ['All', 'Paper', 'Plastic', 'Metal', 'E-Waste'];

export default function RateCard() {
  const { city } = useOutletContext();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [applianceTab, setApplianceTab] = useState('working');
  const [rateCards, setRateCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetchRateCards(city)
      .then((list) => {
        if (active) setRateCards(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (active) {
          setRateCards([]);
          setError(err.response?.data?.message || err.message || 'Failed to load rate card.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [city]);

  const isApplianceItem = (item) =>
    Boolean(item.isAppliance) ||
    String(item.category || '').toLowerCase().includes('appliance');

  const standardItems = rateCards.filter((item) => !isApplianceItem(item));
  const applianceItems = rateCards.filter((item) => isApplianceItem(item));

  const filteredStandard = standardItems.filter((item) => {
    const matchesCat =
      selectedCategory === 'All' ||
      String(item.category || '').toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch = String(item.name || '')
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const filteredAppliances = applianceItems.filter((item) =>
    String(item.name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">
            Fixed Scrap Rate Card — {city}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Standardized per-kg and per-piece rates. Updated daily with local dealer prices.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items (e.g. Copper, AC)..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-card bg-red-50 border border-red-200 text-xs text-status-cancelled flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-surface border border-border-subtle rounded-card p-8 text-center text-sm text-ink-muted">
          Loading {city} rate card...
        </div>
      ) : (
        <>
          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-surface text-ink-muted border-border-subtle hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredStandard.length === 0 ? (
              <div className="bg-surface border border-border-subtle rounded-card p-6 text-center text-sm text-ink-muted">
                No scrap items match your current filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredStandard.map((item) => {
                  const id = item._id || item.id;
                  const unavailable = Boolean(item.outOfService || item.isAvailable === false);
                  const displayPrice = item.price ?? item.pricePerUnit ?? 0;

                  return (
                    <div
                      key={id}
                      className={`bg-surface border border-border-subtle rounded-card p-4 flex items-center justify-between shadow-xs ${
                        unavailable ? 'opacity-65' : ''
                      }`}
                    >
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full">
                          {item.category}
                        </span>
                        <h3 className="mt-1.5 font-semibold text-ink">{item.name}</h3>
                      </div>
                      <div className="text-right">
                        {unavailable ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-50 text-status-cancelled border border-red-200">
                            <Ban className="w-3 h-3" /> Out of Service
                          </span>
                        ) : (
                          <>
                            <p className="text-lg font-bold text-brand-700">₹{displayPrice}</p>
                            <p className="text-xs text-ink-muted">per {item.unit || 'kg'}</p>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-surface border border-border-subtle rounded-card p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">Large Appliances (Per Piece)</h2>
                <p className="text-xs text-ink-muted">
                  Toggle condition to view exact buyback rates.
                </p>
              </div>

              <div className="inline-flex p-1 rounded-btn bg-surface-muted border border-border-subtle">
                <button
                  onClick={() => setApplianceTab('working')}
                  className={`px-3 py-1.5 rounded-btn text-xs font-medium transition-colors cursor-pointer ${
                    applianceTab === 'working'
                      ? 'bg-brand-600 text-white'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Working
                </button>
                <button
                  onClick={() => setApplianceTab('nonWorking')}
                  className={`px-3 py-1.5 rounded-btn text-xs font-medium transition-colors cursor-pointer ${
                    applianceTab === 'nonWorking'
                      ? 'bg-brand-600 text-white'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Non-Working
                </button>
              </div>
            </div>

            {filteredAppliances.length === 0 ? (
              <p className="text-xs text-ink-muted">No large appliances listed for {city}.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredAppliances.map((item) => {
                  const id = item._id || item.id;
                  const unavailable = Boolean(item.outOfService || item.isAvailable === false);
                  const workingPrice = item.workingPrice ?? item.price ?? item.pricePerUnit ?? 0;
                  const nonWorkingPrice = item.nonWorkingPrice ?? workingPrice;

                  return (
                    <div
                      key={id}
                      className={`p-4 rounded-btn bg-surface-muted border border-border-subtle flex items-center justify-between gap-2 ${
                        unavailable ? 'opacity-65' : ''
                      }`}
                    >
                      <span className="font-medium text-sm text-ink">{item.name}</span>
                      {unavailable ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-status-cancelled border border-red-200 shrink-0">
                          <Ban className="w-3 h-3" /> Out of Service
                        </span>
                      ) : (
                        <span className="font-bold text-brand-700">
                          ₹{applianceTab === 'working' ? workingPrice : nonWorkingPrice}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <div className="flex items-center justify-between bg-brand-50 border border-brand-100 rounded-card p-5">
        <div>
          <h3 className="font-semibold text-ink">Ready to clear out your scrap?</h3>
          <p className="text-xs text-ink-muted">
            Free doorstep pickup in {city} with digital weighing.
          </p>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition-colors shrink-0"
        >
          Book Pickup <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}