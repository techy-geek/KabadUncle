import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  BatteryCharging,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileText,
  IndianRupee,
  Loader2,
  MapPin,
  Minus,
  Package,
  Plus,
  Quote,
  Scale,
  ShieldCheck,
  Star,
  Truck,
  WashingMachine,
  Wrench,
  Zap,
} from 'lucide-react';
import { fetchRateCards, fetchZones, groupApplianceRateCards } from '../lib/api';

const CALC_CATEGORIES = ['All', 'Paper', 'Plastic', 'Metals', 'Appliances/E-Waste'];

const MARQUEE_ITEMS = [
  'Calibrated Digital Scales',
  'Zero Hidden Deductions',
  'Instant UPI Settlement',
  'Rate Lock on Booking',
  'Verified Pickup Partners',
  'Digital Itemized Receipts',
  'Guwahati & Patna Pilot Zones',
];

const COLLECT_ITEMS = [
  {
    icon: FileText,
    title: 'Paper & Cartons',
    desc: 'Newspapers, corrugated boxes, office paper, books & magazines.',
    accent: 'bg-amber-50 text-amber-700 border-amber-100',
  },
  {
    icon: Wrench,
    title: 'Metals',
    desc: 'Iron, steel, aluminium utensils, copper wire, brass & tin.',
    accent: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  {
    icon: Package,
    title: 'Plastics',
    desc: 'PET bottles, rigid containers, buckets, crates & clean packaging.',
    accent: 'bg-sky-50 text-sky-700 border-sky-100',
  },
  {
    icon: Cpu,
    title: 'E-Waste',
    desc: 'Old laptops, CPUs, routers, monitors, chargers & circuit boards.',
    accent: 'bg-violet-50 text-violet-700 border-violet-100',
  },
  {
    icon: WashingMachine,
    title: 'Home Appliances',
    desc: 'Split/window ACs, refrigerators, washing machines & LED TVs.',
    accent: 'bg-brand-50 text-brand-700 border-brand-100',
  },
  {
    icon: BatteryCharging,
    title: 'Batteries & Heavy Scrap',
    desc: 'Inverter batteries, UPS units, heavy iron gates & bulk clears.',
    accent: 'bg-rose-50 text-rose-700 border-rose-100',
  },
];

const TESTIMONIALS = [
  {
    name: 'Ananya Baruah',
    location: 'Bharalumukh, Guwahati',
    quote:
      'The partner weighed our old newspapers and iron grill right in front of me on a digital scale. Received ₹680 via UPI before he left the gate.',
    rating: 5,
    payout: '₹680 paid via UPI',
  },
  {
    name: 'Rajesh Kumar',
    location: 'Kankarbagh, Patna',
    quote:
      'Sold a non-working split AC and cartons without any awkward bargaining. The rate was locked when I booked online and matched my digital receipt.',
    rating: 5,
    payout: '₹2,840 paid via UPI',
  },
  {
    name: 'Priyanka Das',
    location: 'Kumarpara, Guwahati',
    quote:
      'Booked a Friday slot in under a minute. Punctual pickup, photo proof of the weighing scale, and clean itemized breakdown in my dashboard.',
    rating: 5,
    payout: '₹520 paid via UPI',
  },
];

const FAQS = [
  {
    q: 'Is doorstep scrap pickup free?',
    a: 'Yes, pickup is completely free for orders of ₹150 or above. If the final weighed scrap value is below ₹150, a flat ₹50 doorstep convenience fee is deducted from the gross payout (or collected via Admin UPI QR if net payout is negative).',
  },
  {
    q: 'How are scrap prices calculated and locked?',
    a: 'Prices come straight from your city’s live rate card (Guwahati or Patna). The exact rate is locked the moment you create your booking, so even if market prices change before your slot, your payout stays protected.',
  },
  {
    q: 'How does payment work on pickup day?',
    a: 'Our verified partner weighs your scrap on a calibrated digital scale and uploads scale photo proof. Once verified, you receive an instant payout via UPI (or cash) along with an itemized digital receipt in your KabadUncle dashboard.',
  },
  {
    q: 'How do Working vs. Non-Working appliance rates work?',
    a: 'Large appliances like ACs, refrigerators, washing machines, and TVs have separate locked rates for working and non-working conditions. Select the matching condition and upload up to 2 photos per appliance during booking.',
  },
  {
    q: 'Can I cancel or reschedule my pickup?',
    a: 'Yes. You can cancel or reschedule from your dashboard up to 2 hours before your scheduled slot window. If a zone is temporarily paused, affected bookings are marked Reschedule Required so you can pick a new date anytime.',
  },
];

function getSeoPathForZone(zone) {
  const name = String(zone?.zoneName || '').toLowerCase();
  const slug = String(zone?.slug || '').toLowerCase();
  if (name.includes('bharalumukh') || slug.includes('bharalumukh')) {
    return '/scrap-pickup-bharalumukh';
  }
  if (name.includes('kumarpara') || slug.includes('kumarpara')) {
    return '/scrap-pickup-kumarpara';
  }
  if (name.includes('patna') || slug.includes('patna') || String(zone?.city || '').toLowerCase() === 'patna') {
    return '/scrap-pickup-patna';
  }
  return '/book';
}

function formatActiveDays(days) {
  if (!Array.isArray(days) || days.length === 0) return 'Schedule on booking';
  if (days.length === 7) return 'Daily';
  const short = days.map((d) => String(d).slice(0, 3));
  if (days.length >= 3) {
    const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const idxs = short.map((s) => order.indexOf(s)).filter((i) => i >= 0);
    const contiguous = idxs.length === short.length && idxs.every((v, i) => i === 0 || v === idxs[i - 1] + 1);
    if (contiguous) return `${short[0]} – ${short[short.length - 1]}`;
  }
  return short.join(', ');
}

export default function Home() {
  const { city } = useOutletContext();
  const navigate = useNavigate();

  // Live rates for calculator
  const [rateCards, setRateCards] = useState([]);
  const [loadingRates, setLoadingRates] = useState(true);
  const [calcCategory, setCalcCategory] = useState('All');
  const [applianceCondition, setApplianceCondition] = useState('working');
  const [quantities, setQuantities] = useState({});

  // Live zones from GET /zones
  const [zones, setZones] = useState([]);
  const [loadingZones, setLoadingZones] = useState(true);

  // FAQ accordion
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadingRates(true);
    setQuantities({});

    fetchRateCards(city)
      .then((list) => {
        if (active) setRateCards(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setRateCards([]);
      })
      .finally(() => {
        if (active) setLoadingRates(false);
      });

    return () => {
      active = false;
    };
  }, [city]);

  useEffect(() => {
    let active = true;
    setLoadingZones(true);

    fetchZones()
      .then((list) => {
        if (active) setZones(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setZones([]);
      })
      .finally(() => {
        if (active) setLoadingZones(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const standardItems = useMemo(
    () => rateCards.filter((item) => !item.isAppliance && item.isAvailable !== false),
    [rateCards]
  );

  const applianceGroups = useMemo(
    () =>
      groupApplianceRateCards(
        rateCards.filter((item) => item.isAppliance && item.isAvailable !== false)
      ),
    [rateCards]
  );

  const visibleCalculatorRows = useMemo(() => {
    const rows = [];
    if (calcCategory === 'All' || calcCategory !== 'Appliances/E-Waste') {
      standardItems
        .filter((i) => calcCategory === 'All' || i.category === calcCategory)
        .forEach((item) => {
          rows.push({
            rowKey: item._id,
            rateCardId: item._id,
            name: item.itemName?.en || item.name,
            category: item.category,
            unit: item.unit || 'kg',
            price: Number(item.fixedPrice ?? item.price ?? 0),
            isAppliance: false,
          });
        });
    }
    if (calcCategory === 'All' || calcCategory === 'Appliances/E-Waste') {
      applianceGroups.forEach((grp) => {
        const variant =
          applianceCondition === 'non-working'
            ? grp.nonWorking || grp.working
            : grp.working || grp.nonWorking;
        if (!variant) return;
        rows.push({
          rowKey: `${grp.key}-${variant.condition}`,
          rateCardId: variant._id,
          name: grp.name,
          category: grp.category,
          unit: variant.unit || 'piece',
          price: Number(variant.fixedPrice ?? variant.price ?? 0),
          condition: variant.condition,
          isAppliance: true,
        });
      });
    }
    return rows;
  }, [standardItems, applianceGroups, calcCategory, applianceCondition]);

  const adjustQty = (rateCardId, delta) => {
    setQuantities((prev) => {
      const current = Number(prev[rateCardId] || 0);
      const next = Math.max(0, Number((current + delta).toFixed(1)));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[rateCardId];
        return copy;
      }
      return { ...prev, [rateCardId]: next };
    });
  };

  const estimateSummary = useMemo(() => {
    const byId = new Map(rateCards.map((r) => [r._id, r]));
    const selected = Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const doc = byId.get(id);
        if (!doc) return null;
        const unitPrice = Number(doc.fixedPrice ?? doc.price ?? 0);
        return {
          rateCardId: id,
          name: doc.itemName?.en || doc.name,
          condition: doc.condition,
          unit: doc.unit || 'kg',
          quantity: qty,
          unitPrice,
          lineTotal: Number((unitPrice * qty).toFixed(2)),
        };
      })
      .filter(Boolean);

    const gross = selected.reduce((sum, i) => sum + i.lineTotal, 0);
    const feeApplies = gross > 0 && gross < 150;
    const doorstepFee = feeApplies ? 50 : 0;
    const net = Number((gross - doorstepFee).toFixed(2));
    return { selected, gross, feeApplies, doorstepFee, net };
  }, [quantities, rateCards]);

  const handleBookWithEstimate = () => {
    navigate('/book', {
      state: { prefillItems: quantities },
    });
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-4">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-surface border border-border-subtle rounded-3xl shadow-sm">
        <div className="ku-hero-grid absolute inset-0 pointer-events-none opacity-80" />
        <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
              Live in {city} • Fixed Rate Doorstep Pickup
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold text-ink leading-[1.08] tracking-tight">
              Turn household scrap into{' '}
              <span className="text-brand-600">instant UPI cash</span>.
            </h1>

            <p className="text-base sm:text-lg text-ink-muted max-w-xl leading-relaxed">
              No haggling, no rigged scales. Book a doorstep pickup in 60 seconds, get your scrap
              weighed on calibrated digital scales, and receive locked-rate payouts with a digital
              receipt.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/book"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-all shadow-sm hover:shadow-md"
              >
                Book Free Doorstep Pickup
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/rates"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-btn bg-surface border border-border-strong text-ink text-sm font-semibold hover:bg-surface-muted transition-colors"
              >
                Check Live Rates
              </Link>
            </div>

            {/* 3-Item Trust Strip */}
            <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl">
              {[
                { icon: Scale, label: 'Digital Scale Accuracy' },
                { icon: Zap, label: 'Instant UPI Payout' },
                { icon: ShieldCheck, label: 'Verified Partners' },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-surface-muted/90 border border-border-subtle"
                >
                  <span className="w-7 h-7 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-semibold text-ink-secondary">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Modern Pickup / Weigh-in Visual Card */}
          <div className="lg:col-span-5">
            <div className="bg-surface border border-border-subtle rounded-2xl p-5 sm:p-6 shadow-lg space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center">
                    <Truck className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-ink-muted">Live Pickup Receipt Preview</p>
                    <p className="text-sm font-bold text-ink">{city} Verified Partner</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-[11px] font-semibold">
                  <BadgeCheck className="w-3.5 h-3.5" /> Locked
                </span>
              </div>

              <div className="rounded-xl bg-surface-muted border border-border-subtle p-4 space-y-2.5">
                {[
                  { item: 'Newspaper', qty: '12.5 kg', rate: '₹14/kg', total: '₹175' },
                  { item: 'Iron / Steel', qty: '8.0 kg', rate: '₹26/kg', total: '₹208' },
                  { item: 'Copper Wire', qty: '1.2 kg', rate: '₹420/kg', total: '₹504' },
                ].map((row) => (
                  <div key={row.item} className="flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-ink">{row.item}</p>
                      <p className="text-ink-muted">
                        {row.qty} × {row.rate}
                      </p>
                    </div>
                    <span className="font-bold text-ink">{row.total}</span>
                  </div>
                ))}
                <div className="pt-2.5 border-t border-border-subtle flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-muted">Doorstep Fee (Order ≥ ₹150)</span>
                  <span className="text-xs font-semibold text-brand-700">₹0 FREE</span>
                </div>
              </div>

              <div className="rounded-xl bg-brand-900 text-white p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-brand-200 font-medium uppercase tracking-wider">
                    Instant UPI Payout
                  </p>
                  <p className="text-2xl font-extrabold tracking-tight">₹887</p>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-600/40 text-brand-100 text-[11px] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Settled
                  </span>
                  <p className="text-[11px] text-brand-200 mt-1">Photo proof attached</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle Horizontal Trust Marquee */}
        <div className="relative border-t border-border-subtle bg-surface-muted/80 py-3 overflow-hidden">
          <div className="ku-marquee-track flex items-center gap-8 text-xs font-semibold text-ink-muted">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span key={`${item}-${idx}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. 3-STEP HOW IT WORKS */}
      <section id="how-it-works" className="scroll-mt-24 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Simple Process
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
              How KabadUncle Works
            </h2>
          </div>
          <p className="text-sm text-ink-muted max-w-md">
            From scheduling online to instant UPI transfer, every step is transparent and recorded.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              icon: CalendarCheck,
              title: 'Schedule in 60s',
              desc: 'Select your scrap items, check your city’s locked rate card, and choose a doorstep slot window.',
            },
            {
              step: '02',
              icon: Scale,
              title: 'Doorstep Digital Weighing',
              desc: 'A verified KabadUncle partner arrives with a calibrated digital scale and captures weighing photo proof.',
            },
            {
              step: '03',
              icon: IndianRupee,
              title: 'Instant UPI Transfer',
              desc: 'Approve your transparent settlement and receive direct UPI (or cash) payment with a digital receipt.',
            },
          ].map(({ step, icon: Icon, title, desc }) => (
            <div
              key={step}
              className="group bg-surface border border-border-subtle rounded-2xl p-6 shadow-xs hover:border-brand-200 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between mb-5">
                <span className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 border border-brand-100 flex items-center justify-center group-hover:bg-brand-600 group-hover:text-white transition-colors">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-3xl font-extrabold text-surface-elevated group-hover:text-brand-100 transition-colors select-none">
                  {step}
                </span>
              </div>
              <h3 className="text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. INTERACTIVE LIVE SCRAP RATE CALCULATOR */}
      <section id="calculator" className="scroll-mt-24 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Live Estimator • {city}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
              Interactive Scrap Rate Calculator
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              Powered by live {city} rate cards. Tap <span className="font-semibold text-ink">+</span> to estimate your payout before booking.
            </p>
          </div>
          <Link
            to="/rates"
            className="text-sm font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1 shrink-0"
          >
            View full rate card <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Category Filter Pills + Appliance Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {CALC_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCalcCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                  calcCategory === cat
                    ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                    : 'bg-surface text-ink-secondary border-border-subtle hover:border-border-strong'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {(calcCategory === 'All' || calcCategory === 'Appliances/E-Waste') && (
            <div className="inline-flex p-1 rounded-btn bg-surface border border-border-subtle self-start sm:self-auto">
              <button
                onClick={() => setApplianceCondition('working')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  applianceCondition === 'working'
                    ? 'bg-brand-600 text-white'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Working
              </button>
              <button
                onClick={() => setApplianceCondition('non-working')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  applianceCondition === 'non-working'
                    ? 'bg-brand-600 text-white'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Non-Working
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Items Grid */}
          <div className="lg:col-span-8">
            {loadingRates ? (
              <div className="bg-surface border border-border-subtle rounded-2xl p-10 text-center text-sm text-ink-muted flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                Loading live {city} rates...
              </div>
            ) : visibleCalculatorRows.length === 0 ? (
              <div className="bg-surface border border-border-subtle rounded-2xl p-8 text-center text-sm text-ink-muted">
                No items available in this category for {city}.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {visibleCalculatorRows.map((item) => {
                  const qty = Number(quantities[item.rateCardId] || 0);
                  const step = item.isAppliance ? 1 : 1;
                  return (
                    <div
                      key={item.rowKey}
                      className={`bg-surface border rounded-2xl p-4 flex items-center justify-between gap-3 transition-all ${
                        qty > 0
                          ? 'border-brand-600 ring-1 ring-brand-500/20 bg-brand-50/30 shadow-xs'
                          : 'border-border-subtle hover:border-border-strong'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-surface-elevated text-ink-secondary">
                            {item.category === 'Appliances/E-Waste' ? 'Appliance' : item.category}
                          </span>
                          {item.condition && (
                            <span
                              className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ${
                                item.condition === 'working'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {item.condition}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm font-bold text-ink truncate">{item.name}</p>
                        <p className="text-xs font-semibold text-brand-700">
                          ₹{item.price} <span className="text-ink-muted font-normal">/ {item.unit}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustQty(item.rateCardId, -step)}
                          disabled={qty === 0}
                          aria-label={`Decrease ${item.name}`}
                          className="w-8 h-8 rounded-lg border border-border-subtle bg-surface flex items-center justify-center text-ink-secondary hover:bg-surface-muted disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold text-ink tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustQty(item.rateCardId, step)}
                          aria-label={`Increase ${item.name}`}
                          className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center hover:bg-brand-700 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sticky Estimate Summary Card */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-surface border border-border-subtle rounded-2xl p-5 sm:p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">Your Scrap Estimate</h3>
                <span className="text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-100">
                  {city}
                </span>
              </div>

              {estimateSummary.selected.length === 0 ? (
                <div className="rounded-xl bg-surface-muted border border-dashed border-border-strong p-5 text-center">
                  <Scale className="w-6 h-6 text-ink-muted mx-auto mb-2" />
                  <p className="text-xs text-ink-muted">
                    Use the <strong className="text-ink">+</strong> buttons to add scrap items and
                    see your instant UPI payout estimate.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {estimateSummary.selected.map((row) => (
                    <div
                      key={row.rateCardId}
                      className="flex items-center justify-between text-xs py-1.5 border-b border-border-subtle last:border-0"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-ink truncate">
                          {row.name}
                          {row.condition && row.condition !== 'standard' ? ` (${row.condition})` : ''}
                        </p>
                        <p className="text-ink-muted">
                          {row.quantity} {row.unit} × ₹{row.unitPrice}
                        </p>
                      </div>
                      <span className="font-bold text-ink shrink-0">₹{row.lineTotal}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-border-subtle space-y-1.5 text-xs">
                <div className="flex justify-between text-ink-muted">
                  <span>Estimated Gross</span>
                  <span className="font-semibold text-ink">₹{estimateSummary.gross}</span>
                </div>
                <div className="flex justify-between text-ink-muted">
                  <span>Doorstep Fee</span>
                  <span className={estimateSummary.feeApplies ? 'font-semibold text-amber-700' : 'font-semibold text-brand-700'}>
                    {estimateSummary.gross === 0
                      ? '—'
                      : estimateSummary.feeApplies
                        ? `-₹${estimateSummary.doorstepFee}`
                        : '₹0 (FREE)'}
                  </span>
                </div>
                <div className="pt-2 border-t border-border-subtle flex items-baseline justify-between">
                  <span className="text-sm font-bold text-ink">Estimated UPI Payout</span>
                  <span className={`text-2xl font-extrabold tabular-nums ${estimateSummary.net < 0 ? 'text-status-cancelled' : 'text-brand-700'}`}>
                    ₹{estimateSummary.gross === 0 ? 0 : estimateSummary.net}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 text-[11px] text-amber-900 leading-relaxed">
                <strong>Honest Pricing Note:</strong> Doorstep pickup is <strong>free on orders ≥ ₹150</strong>.
                Orders below ₹150 carry a flat <strong>₹50 doorstep fee</strong> (if total is below ₹50, balance is collected via Admin UPI QR).
              </div>

              <button
                type="button"
                onClick={handleBookWithEstimate}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors cursor-pointer shadow-xs"
              >
                {estimateSummary.selected.length > 0
                  ? 'Book Pickup With These Items'
                  : 'Book a Doorstep Pickup'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. WHAT WE COLLECT */}
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Categories Accepted
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
            What We Collect
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {COLLECT_ITEMS.map(({ icon: Icon, title, desc, accent }) => (
            <div
              key={title}
              className="bg-surface border border-border-subtle rounded-2xl p-5 hover:border-brand-200 hover:shadow-sm transition-all"
            >
              <span className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${accent}`}>
                <Icon className="w-5 h-5" />
              </span>
              <h3 className="font-bold text-ink">{title}</h3>
              <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. LIVE SERVICE ZONES (FROM GET /zones) */}
      <section id="service-zones" className="scroll-mt-24 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Live Coverage
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
              Active Pilot Service Zones
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              Real-time zone status, active pickup days, and serviceable pincodes.
            </p>
          </div>
          <Link
            to="/book"
            className="text-sm font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
          >
            Check your pincode <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingZones ? (
          <div className="bg-surface border border-border-subtle rounded-2xl p-8 text-center text-sm text-ink-muted flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
            Fetching live service zones...
          </div>
        ) : zones.length === 0 ? (
          <div className="bg-surface border border-border-subtle rounded-2xl p-8 text-center text-sm text-ink-muted">
            No service zones are currently published.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {zones.map((zone) => {
              const paused = Boolean(zone.isPaused);
              const seoPath = getSeoPathForZone(zone);
              const pincodes = Array.isArray(zone.pincodes) ? zone.pincodes : [];
              return (
                <div
                  key={zone._id || zone.zoneName}
                  className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-brand-200 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                          {zone.city}
                        </span>
                        <h3 className="text-lg font-bold text-ink flex items-center gap-1.5 mt-0.5">
                          <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
                          {zone.zoneName || zone.name}
                        </h3>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                          paused
                            ? 'bg-red-50 text-status-cancelled border-red-200'
                            : 'bg-brand-50 text-brand-700 border-brand-200'
                        }`}
                      >
                        {paused ? 'Paused' : 'Active'}
                      </span>
                    </div>

                    <div className="text-xs text-ink-secondary space-y-1">
                      <p>
                        <strong className="text-ink">Days:</strong>{' '}
                        {formatActiveDays(zone.activeDays)}
                      </p>
                      <p>
                        <strong className="text-ink">Pincodes:</strong>{' '}
                        {pincodes.length > 0 ? pincodes.join(', ') : 'Check at booking'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border-subtle flex items-center justify-between">
                    <Link
                      to={seoPath}
                      className="text-xs font-semibold text-brand-700 hover:underline inline-flex items-center gap-1"
                    >
                      Zone details <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to="/book"
                      className="text-xs font-semibold text-ink-secondary hover:text-brand-700"
                    >
                      Book slot
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. CUSTOMER STORIES */}
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Verified Pickups
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Trusted by Households in Guwahati & Patna
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="bg-surface border border-border-subtle rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <Quote className="w-5 h-5 text-brand-100" />
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              </div>
              <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-ink">{t.name}</p>
                  <p className="text-xs text-ink-muted">{t.location}</p>
                </div>
                <span className="px-2 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-100 text-[10px] font-semibold whitespace-nowrap">
                  {t.payout}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. ACCORDION FAQ */}
      <section id="faq" className="scroll-mt-24 max-w-3xl mx-auto w-full space-y-6">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">FAQ</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-surface-muted/60 transition-colors"
                >
                  <span className="text-sm font-bold text-ink">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-ink-muted shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-brand-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-ink-muted leading-relaxed border-t border-border-subtle/60 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
