import { Link, useOutletContext } from 'react-router-dom';
import { CalendarCheck, Scale, IndianRupee, MapPin, ArrowRight, ShieldCheck } from 'lucide-react';
import { SERVICE_ZONES } from '../data/mockData';

export default function Home() {
  const { city } = useOutletContext();
  const zones = SERVICE_ZONES[city] || [];

  const steps = [
    {
      icon: CalendarCheck,
      title: '1. Book a Slot',
      desc: 'Pick your scrap categories and a convenient doorstep pickup window.',
    },
    {
      icon: Scale,
      title: '2. Digital Weighing',
      desc: 'Verified partners weigh your scrap on calibrated digital scales.',
    },
    {
      icon: IndianRupee,
      title: '3. Instant UPI Payout',
      desc: 'Receive transparent, fixed-rate payment directly via UPI or cash.',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="bg-surface border border-border-subtle rounded-card p-6 sm:p-10 shadow-xs">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-100 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Now live in {city}
          </span>
          <h1 className="mt-4 text-3xl sm:text-4xl font-bold text-ink leading-tight">
            Sell your household scrap at fixed, transparent rates.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-ink-muted">
            No haggling, no rigged scales. Schedule a free doorstep pickup in {city} and get paid
            instantly with a digital receipt.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/book"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition-colors"
            >
              Schedule a Pickup
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/rates"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-surface border border-border-subtle text-sm font-medium text-ink hover:bg-surface-muted transition-colors"
            >
              Check Today&apos;s Rates
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section>
        <h2 className="text-xl font-bold text-ink mb-4">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="bg-surface border border-border-subtle rounded-card p-5 shadow-xs"
            >
              <div className="w-10 h-10 rounded-btn bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Active Pickup Zones */}
      <section className="bg-surface border border-border-subtle rounded-card p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-xl font-bold text-ink">Active Pickup Zones in {city}</h2>
            <p className="text-sm text-ink-muted">
              Switch cities in the top bar to view slots for Guwahati or Patna.
            </p>
          </div>
          <Link to="/book" className="text-sm font-medium text-brand-600 hover:underline">
            Book in your zone →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {zones.map((zone) => (
            <div
              key={zone.name}
              className="p-4 rounded-btn bg-surface-muted border border-border-subtle"
            >
              <div className="flex items-center gap-1.5 font-semibold text-ink">
                <MapPin className="w-4 h-4 text-brand-600" />
                {zone.name}
              </div>
              <p className="mt-1 text-xs font-medium text-brand-700">{zone.days}</p>
              <p className="text-xs text-ink-muted">{zone.slots}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}