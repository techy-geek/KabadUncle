import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { fetchRates } from '../lib/api';

const CATEGORIES = ['All', 'Paper', 'Plastic', 'Metal'];

export default function RateCard() {
  const { city } = useOutletContext();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [applianceTab, setApplianceTab] = useState('working');
  const [cityData, setCityData] = useState({ standard: [], appliances: [] });

  useEffect(() => {
    let active = true;
    fetchRates(city).then((data) => {
      if (active && data) setCityData(data);
    });
    return () => {
      active = false;
    };
  }, [city]);

  const filteredStandard = cityData.standard.filter((item) => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const filteredAppliances = cityData.appliances.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStandard.map((item) => (
            <div
              key={item.id}
              className="bg-surface border border-border-subtle rounded-card p-4 flex items-center justify-between shadow-xs"
            >
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full">
                  {item.category}
                </span>
                <h3 className="mt-1.5 font-semibold text-ink">{item.name}</h3>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-brand-700">₹{item.price}</p>
                <p className="text-xs text-ink-muted">per {item.unit}</p>
              </div>
            </div>
          ))}
        </div>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredAppliances.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-btn bg-surface-muted border border-border-subtle flex items-center justify-between"
            >
              <span className="font-medium text-sm text-ink">{item.name}</span>
              <span className="font-bold text-brand-700">
                ₹{applianceTab === 'working' ? item.workingPrice : item.nonWorkingPrice}
              </span>
            </div>
          ))}
        </div>
      </section>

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