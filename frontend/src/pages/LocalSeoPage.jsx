import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Calendar, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';

const LOCATION_CONTENT = {
  bharalumukh: {
    city: 'Guwahati',
    name: 'Bharalumukh, Guwahati',
    title: 'Online Scrap Pickup in Bharalumukh, Guwahati | KabadUncle',
    metaDescription:
      'Sell newspapers, plastic, iron, copper, and old ACs from your doorstep in Bharalumukh (781009), Guwahati with digital weighing and instant UPI payment.',
    pincodes: ['781009', '781005'],
    schedule: 'Monday – Thursday (10:00 AM - 7:00 PM)',
    landmarks: 'AT Road, Bharalumukh Police Station, Shantipur, Machkhowa, and Fatasil Ambari',
    highlights: [
      'Same-week doorstep collection across Bharalumukh & Shantipur lanes.',
      'Transparent digital scale weighing with photo proof on every pickup.',
      'Best buyback prices for Split/Window ACs, refrigerators, and bulk paper.',
    ],
  },
  kumarpara: {
    city: 'Guwahati',
    name: 'Kumarpara, Guwahati',
    title: 'Online Scrap Pickup in Kumarpara, Guwahati | KabadUncle',
    metaDescription:
      'Book verified doorstep kabadiwala service in Kumarpara & Athgaon (781001), Guwahati. Fixed rate card, digital scale proof, and instant UPI payout.',
    pincodes: ['781001', '781024'],
    schedule: 'Friday – Saturday (10:00 AM - 7:00 PM)',
    landmarks: 'Kumarpara Panchali, Athgaon, Fancy Bazar, Panbazar, and Zoo Road',
    highlights: [
      'Dedicated Friday–Saturday pickup fleet for Kumarpara & Athgaon households and shops.',
      'Zero haggling—rates lock when you schedule your slot.',
      'Admin-verified digital receipts with itemized weights and UTR references.',
    ],
  },
  patna: {
    city: 'Patna',
    name: 'Patna (Boring Road & Kankarbagh)',
    title: 'Online Scrap Pickup in Patna — Boring Road & Kankarbagh | KabadUncle',
    metaDescription:
      'Schedule online scrap collection in Patna (800001, 800020). Sell paper, metal, e-waste, and appliances at fixed rates with instant UPI or cash payment.',
    pincodes: ['800001', '800020', '800002', '800025'],
    schedule: 'Monday – Saturday (10:00 AM - 7:00 PM)',
    landmarks: 'Boring Road, Fraser Road, Kankarbagh, Hanuman Nagar, and Bailey Road',
    highlights: [
      'Covers both Boring Road and Kankarbagh residential colonies with scheduled time windows.',
      'Supports Hindi, Bhojpuri, and English right inside the app.',
      'Safe appliance dismantling and instant doorstep UPI settlement.',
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
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-surface border border-border-subtle rounded-card p-6 sm:p-8 shadow-xs space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-100 text-xs font-semibold text-brand-700">
          <MapPin className="w-3.5 h-3.5" /> Local Doorstep Service • {data.city}
        </span>

        <h1 className="text-2xl sm:text-3xl font-bold text-ink">
          Doorstep Scrap Pickup in {data.name}
        </h1>
        <p className="text-sm text-ink-muted">{data.metaDescription}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
          <div className="p-3.5 rounded-btn bg-surface-muted border border-border-subtle">
            <p className="text-ink-muted font-medium flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-brand-600" /> Active Pickup Days
            </p>
            <p className="mt-1 font-semibold text-ink">{data.schedule}</p>
          </div>
          <div className="p-3.5 rounded-btn bg-surface-muted border border-border-subtle">
            <p className="text-ink-muted font-medium flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-brand-600" /> Serviceable Pincodes
            </p>
            <p className="mt-1 font-semibold text-ink">{data.pincodes.join(', ')}</p>
          </div>
        </div>

        <p className="text-xs text-ink-muted">
          <strong>Areas covered:</strong> {data.landmarks}.
        </p>

        <ul className="space-y-2 pt-2">
          {data.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2 text-sm text-ink">
              <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
              <span>{h}</span>
            </li>
          ))}
        </ul>

        <div className="pt-4 flex flex-wrap gap-3">
          <Link
            to="/book"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
          >
            Book Pickup in {data.name.split(',')[0]} <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/rates"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-btn border border-border-subtle text-sm font-semibold text-ink hover:bg-surface-muted"
          >
            Check {data.city} Rate Card
          </Link>
        </div>
      </div>

      <div className="p-4 rounded-card bg-brand-50 border border-brand-100 flex items-center gap-3 text-xs text-brand-700">
        <ShieldCheck className="w-5 h-5 shrink-0" />
        <span>
          Every KabadUncle pickup includes digital weighing, verified partner ID, and an
          Admin-verified digital receipt.
        </span>
      </div>
    </div>
  );
}
