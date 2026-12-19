import { Link } from 'react-router-dom';

export function LocalityLandingPage({ locality, city, activeDays }) {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Local Scrap Pickup • {city}
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Online Scrap Buyer in {locality}, {city}
        </h1>
        <p className="mt-3 text-slate-600">
          Book verified doorstep scrap collection in {locality}. Operating days: <strong>{activeDays}</strong>.
          Free pickup above Minimum Order Value (MOV).
        </p>
        <div className="mt-6 flex gap-3">
          <Link to="/book" className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">
            Book Pickup in {locality}
          </Link>
          <Link to="/rates" className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700">
            Check {city} Rates
          </Link>
        </div>
      </div>
    </section>
  );
}

