import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCity } from '../../context/CityContext';

export function HomePage() {
  const { t } = useTranslation();
  const { city } = useCity();

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-900 p-8 text-white shadow-lg md:p-12">
        <span className="inline-block rounded-full bg-emerald-500/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
          Pilot Live in {city}
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-5xl">
          {t('brand')}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-emerald-100 md:text-lg">
          {t('tagline')}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/book"
            className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-800 shadow hover:bg-emerald-50"
          >
            {t('cta.schedule')}
          </Link>
          <Link
            to="/rates"
            className="rounded-xl border border-emerald-300/60 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            {t('cta.viewRates')}
          </Link>
        </div>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <Link to="/scrap-buyer-bharalumukh-guwahati" className="rounded-xl border border-slate-200 bg-white p-5 hover:border-emerald-500">
          <h2 className="font-bold text-slate-900">Bharalumukh, Guwahati</h2>
          <p className="mt-1 text-sm text-slate-600">Active Days: Monday – Thursday</p>
        </Link>
        <Link to="/scrap-buyer-kumarpara" className="rounded-xl border border-slate-200 bg-white p-5 hover:border-emerald-500">
          <h2 className="font-bold text-slate-900">Kumarpara, Guwahati</h2>
          <p className="mt-1 text-sm text-slate-600">Active Days: Friday – Saturday</p>
        </Link>
        <Link to="/scrap-buyer-patna" className="rounded-xl border border-slate-200 bg-white p-5 hover:border-emerald-500">
          <h2 className="font-bold text-slate-900">Patna Pilot Zone</h2>
          <p className="mt-1 text-sm text-slate-600">Active Days: Monday – Saturday</p>
        </Link>
      </div>
    </section>
  );
}

