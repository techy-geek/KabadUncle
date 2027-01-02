import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Scale,
  Zap,
  Clock,
} from 'lucide-react';

const LOCATION_CONTENT = {
  bharalumukh: {
    city: 'Guwahati',
    name: 'Bharalumukh, Guwahati',
    shortName: 'Bharalumukh',
    title: 'Online Scrap Pickup in Bharalumukh, Guwahati | KabadUncle',
    metaDescription:
      'Sell newspapers, plastic, iron, copper, and old ACs from your doorstep in Bharalumukh (781009), Guwahati with digital weighing and instant UPI payment.',
    pincodes: ['781009'],
    schedule: 'Monday – Thursday',
    windows: '10:00 AM – 1:00 PM & 2:00 PM – 5:00 PM',
    landmarks: 'AT Road, Bharalumukh Police Station, Shantipur, Machkhowa, and Fatasil Ambari',
    highlights: [
      'Same-week doorstep collection across Bharalumukh & Shantipur lanes.',
      'Transparent digital scale weighing with photo proof on every pickup.',
      'Fixed buyback prices for Split/Window ACs, refrigerators, and bulk paper.',
    ],
  },
  kumarpara: {
    city: 'Guwahati',
    name: 'Kumarpara, Guwahati',
    shortName: 'Kumarpara',
    title: 'Online Scrap Pickup in Kumarpara, Guwahati | KabadUncle',
    metaDescription:
      'Book verified doorstep scrap pickup in Kumarpara & Athgaon (781001), Guwahati. Fixed rate card, digital scale proof, and instant UPI payout.',
    pincodes: ['781001'],
    schedule: 'Friday – Saturday',
    windows: '10:00 AM – 1:00 PM & 2:00 PM – 5:00 PM',
    landmarks: 'Kumarpara Panchali, Athgaon, Fancy Bazar, Panbazar, and Zoo Road',
    highlights: [
      'Dedicated Friday–Saturday pickup fleet for Kumarpara & Athgaon households and shops.',
      'Zero haggling—rates lock when you schedule your slot.',
      'Admin-verified digital receipts with itemized weights and UTR references.',
    ],
  },
  patna: {
    city: 'Patna',
    name: 'Patna Pilot Zone',
    shortName: 'Patna',
    title: 'Online Scrap Pickup in Patna — Pilot Zone | KabadUncle',
    metaDescription:
      'Schedule online scrap collection in Patna (800001, 800002, 800013). Sell paper, metal, e-waste, and appliances at fixed rates with instant UPI or cash payment.',
    pincodes: ['800001', '800002', '800013'],
    schedule: 'Monday – Saturday',
    windows: '10:00 AM – 1:00 PM & 2:00 PM – 5:00 PM',
    landmarks: 'Boring Road, Fraser Road, Kankarbagh, Hanuman Nagar, and Bailey Road',
    highlights: [
      'Dedicated Monday–Saturday collection slots across Patna pilot pincodes.',
      'Locked city-specific rate card protected from market fluctuations.',
      'Safe appliance collection and instant doorstep UPI settlement.',
    ],
  },
};

export default function LocalSeoPage({ locationKey }) {
  const data = LOCATION_CONTENT[locationKey] || LOCATION_CONTENT.bharalumukh;

  useEffect(() => {
    document.title = data.title;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = data.metaDescription;
  }, [data]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Main Hero Card */}
      <section className="relative overflow-hidden bg-surface border border-border-subtle rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
        <div className="ku-hero-grid absolute inset-0 pointer-events-none opacity-60" />
        <div className="relative z-10 space-y-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-xs font-semibold text-brand-700">
            <MapPin className="w-3.5 h-3.5" /> Local Doorstep Service • {data.city}
          </span>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight leading-tight">
            Doorstep Scrap Pickup in <span className="text-brand-600">{data.name}</span>
          </h1>
          <p className="text-base text-ink-muted max-w-2xl leading-relaxed">
            {data.metaDescription}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/book"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors shadow-xs"
            >
              Book Pickup in {data.shortName}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/rates"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-btn bg-surface border border-border-strong text-sm font-semibold text-ink hover:bg-surface-muted transition-colors"
            >
              Check {data.city} Rate Card
            </Link>
          </div>
        </div>
      </section>

      {/* Schedule Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs">
          <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand-600" /> Active Days
          </p>
          <p className="mt-2 text-base font-bold text-ink">{data.schedule}</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs">
          <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-brand-600" /> Slot Windows
          </p>
          <p className="mt-2 text-sm font-bold text-ink">{data.windows}</p>
        </div>
        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs">
          <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-brand-600" /> Seeded Pincodes
          </p>
          <p className="mt-2 text-base font-bold text-ink">{data.pincodes.join(', ')}</p>
        </div>
      </div>

      {/* Highlights Card */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
        <div>
          <h2 className="text-lg font-bold text-ink">Why Residents Choose KabadUncle</h2>
          <p className="text-xs text-ink-muted mt-1">
            Nearby areas covered: {data.landmarks}.
          </p>
        </div>

        <ul className="space-y-3">
          {data.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2.5 text-sm text-ink-secondary">
              <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
              <span>{h}</span>
            </li>
          ))}
        </ul>

        <div className="pt-4 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold text-ink-secondary">
          <span className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-brand-600" /> Digital Scale Proof
          </span>
          <span className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-brand-600" /> Instant UPI Payout
          </span>
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-600" /> Free Pickup ≥ ₹150
          </span>
        </div>
      </section>
    </div>
  );
}
