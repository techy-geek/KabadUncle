import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { axiosClient } from '../../api/axiosClient';
import { useCity } from '../../context/CityContext';

export function RateCardPage() {
  const { i18n } = useTranslation();
  const { city } = useCity();
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    axiosClient
      .get('/rate-cards', { params: { city } })
      .then((res) => setRates(res.data?.data || []))
      .catch(() => setRates([]))
      .finally(() => setLoading(false));
  }, [city]);

  const lang = i18n.language || 'en';

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">{city} Fixed Rate Card</h1>
      <p className="mt-1 text-sm text-slate-600">
        Transparent fixed rates. Large appliances list separate Working vs Non-Working prices.
      </p>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading rate card...</p>
      ) : rates.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
          No rate cards found. Start the backend and run <code className="font-mono">npm run seed</code> to populate pilot rates.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rates.map((item) => (
            <div key={item._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-xs font-semibold uppercase text-emerald-700">{item.category}</span>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                {item.itemName?.[lang] || item.itemName?.en}
              </h2>
              <p className="text-xs text-slate-500 capitalize">Condition: {item.condition}</p>
              <p className="mt-3 text-xl font-extrabold text-slate-900">
                ₹{item.fixedPrice} <span className="text-sm font-normal text-slate-500">/ {item.unit}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

