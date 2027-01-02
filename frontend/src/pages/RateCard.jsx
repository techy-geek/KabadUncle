import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  Cpu,
  FileText,
  Loader2,
  MapPin,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  fetchRateCards,
  getCachedRateCards,
  getFallbackRateCards,
  groupApplianceRateCards,
  isLiveApi,
} from '../lib/api';

const CATEGORIES = [
  { id: 'All', label: 'All Items' },
  { id: 'Paper', label: 'Paper' },
  { id: 'Metals', label: 'Metals' },
  { id: 'Plastic', label: 'Plastic' },
  { id: 'Appliances/E-Waste', label: 'Appliances/E-Waste' },
];

const CATEGORY_META = {
  Paper: {
    icon: FileText,
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-50 text-amber-600 border-amber-100',
  },
  Metals: {
    icon: Wrench,
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    iconBg: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  Plastic: {
    icon: Package,
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    iconBg: 'bg-sky-50 text-sky-600 border-sky-100',
  },
  'Appliances/E-Waste': {
    icon: Cpu,
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
    iconBg: 'bg-violet-50 text-violet-600 border-violet-100',
  },
};

function getInitialCityRates(city) {
  return getCachedRateCards(city) || getFallbackRateCards(city);
}

export default function RateCard() {
  const { city } = useOutletContext();
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [rateCards, setRateCards] = useState(() => getInitialCityRates(city));
  const [refreshing, setRefreshing] = useState(isLiveApi);
  const [rateSource, setRateSource] = useState(() =>
    getCachedRateCards(city) ? 'cache' : 'fallback'
  );

  // Per-appliance-card toggle state: { [groupKey]: 'working' | 'non-working' }
  const [conditionByKey, setConditionByKey] = useState({});
  // Quantities keyed by exact rateCardId so /book receives exact backend RateCard IDs
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    let active = true;

    // 1. Render cached or full fallback catalog immediately (<100ms, zero blank screen)
    const cached = getCachedRateCards(city);
    setRateCards(cached || getFallbackRateCards(city));
    setRateSource(cached ? 'cache' : 'fallback');
    setQuantities({});
    setConditionByKey({});

    if (!isLiveApi) {
      setRefreshing(false);
      return () => {
        active = false;
      };
    }

    // 2. Revalidate silently from backend in the background
    setRefreshing(true);
    fetchRateCards(city)
      .then((liveList) => {
        if (!active) return;
        if (Array.isArray(liveList) && liveList.length > 0) {
          setRateCards(liveList);
          setRateSource('live');
        }
      })
      .catch(() => {
        // Keep displaying cached/fallback catalog gracefully with zero blank screen
      })
      .finally(() => {
        if (active) setRefreshing(false);
      });

    return () => {
      active = false;
    };
  }, [city]);

  const standardItems = useMemo(
    () => rateCards.filter((item) => !item.isAppliance),
    [rateCards]
  );

  const applianceGroups = useMemo(
    () => groupApplianceRateCards(rateCards.filter((item) => item.isAppliance)),
    [rateCards]
  );

  const q = search.trim().toLowerCase();

  // Unified display cards matching the requested rich interactive layout
  const displayCards = useMemo(() => {
    const cards = [];

    standardItems.forEach((item) => {
      const cat = item.category || 'Paper';
      const name = item.itemName?.en || item.name || '';
      if (selectedCategory !== 'All' && cat !== selectedCategory) return;
      if (q && !name.toLowerCase().includes(q) && !cat.toLowerCase().includes(q)) return;

      cards.push({
        type: 'standard',
        key: item._id,
        name,
        category: cat,
        unit: item.unit || 'kg',
        activeDoc: item,
        price: Number(item.fixedPrice ?? item.price ?? 0),
        unavailable: item.isAvailable === false || Boolean(item.outOfService),
      });
    });

    applianceGroups.forEach((grp) => {
      const cat = grp.category || 'Appliances/E-Waste';
      if (selectedCategory !== 'All' && cat !== selectedCategory) return;
      if (q && !grp.name.toLowerCase().includes(q) && !cat.toLowerCase().includes(q)) return;

      const hasBoth = Boolean(grp.working && grp.nonWorking);
      const preferred =
        conditionByKey[grp.key] || (grp.working ? 'working' : 'non-working');
      const activeDoc =
        preferred === 'non-working'
          ? grp.nonWorking || grp.working
          : grp.working || grp.nonWorking;

      cards.push({
        type: 'appliance',
        key: grp.key,
        name: grp.name,
        category: cat,
        unit: grp.unit || 'piece',
        hasBoth,
        workingDoc: grp.working,
        nonWorkingDoc: grp.nonWorking,
        activeCondition: activeDoc?.condition || preferred,
        activeDoc,
        price: Number(activeDoc?.fixedPrice ?? activeDoc?.price ?? 0),
        unavailable:
          !activeDoc || activeDoc.isAvailable === false || Boolean(activeDoc.outOfService),
      });
    });

    return cards;
  }, [standardItems, applianceGroups, selectedCategory, q, conditionByKey]);

  const adjustQty = (rateCardId, delta) => {
    if (!rateCardId) return;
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

  // Switching Working <-> Non-Working transfers any entered quantity to the new condition's rateCardId
  const switchApplianceCondition = (card, nextCondition) => {
    const prevId = card.activeDoc?._id;
    const nextDoc = nextCondition === 'non-working' ? card.nonWorkingDoc : card.workingDoc;
    const nextId = nextDoc?._id;

    setConditionByKey((prev) => ({ ...prev, [card.key]: nextCondition }));

    if (prevId && nextId && prevId !== nextId && quantities[prevId]) {
      setQuantities((prev) => {
        const copy = { ...prev };
        copy[nextId] = Number(((copy[nextId] || 0) + copy[prevId]).toFixed(1));
        delete copy[prevId];
        return copy;
      });
    }
  };

  const resetEstimate = () => setQuantities({});

  const estimateSummary = useMemo(() => {
    const byId = new Map(rateCards.map((r) => [r._id, r]));
    const selected = Object.entries(quantities)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([id, qty]) => {
        const doc = byId.get(id);
        if (!doc) return null;
        const unitPrice = Number(doc.fixedPrice ?? doc.price ?? 0);
        const lineTotal = Number((unitPrice * Number(qty)).toFixed(2));
        return {
          rateCardId: id,
          name: doc.itemName?.en || doc.name,
          category: doc.category,
          condition: doc.condition,
          unit: doc.unit || 'kg',
          quantity: Number(qty),
          unitPrice,
          lineTotal,
        };
      })
      .filter(Boolean);

    const gross = Number(selected.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2));
    const feeApplies = gross > 0 && gross < 150;
    const doorstepFee = feeApplies ? 50 : 0;
    const net = Number((gross - doorstepFee).toFixed(2));
    const totalItems = selected.length;

    return { selected, gross, feeApplies, doorstepFee, net, totalItems };
  }, [quantities, rateCards]);

  const handleBookPickup = () => {
    navigate('/book', {
      state: { prefillItems: quantities },
    });
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-6">
      {/* Header & Controls */}
      <section className="relative overflow-hidden bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="ku-hero-grid absolute inset-0 pointer-events-none opacity-60" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold">
                <MapPin className="w-3.5 h-3.5" /> {city} Live Rate Card
              </span>
              {refreshing ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-elevated border border-border-subtle text-[11px] font-medium text-ink-muted">
                  <Loader2 className="w-3 h-3 animate-spin text-brand-600" />
                  Updating live rates...
                </span>
              ) : rateSource === 'live' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
                  <Sparkles className="w-3 h-3" /> Synced live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                  {rateSource === 'cache' ? 'Cached rates' : 'Estimated catalog'}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-ink tracking-tight">
              Check Live Scrap Rates in <span className="text-brand-600">{city}</span>
            </h1>
            <p className="text-sm text-ink-muted max-w-2xl">
              Add items below to estimate your instant UPI payout. Every price is locked the moment
              you book your doorstep pickup with KabadUncle.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Copper, AC, Cardboard..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-surface border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500 transition-all"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="relative z-10 flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                    : 'bg-surface text-ink-secondary border-border-subtle hover:border-brand-300'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Two-Column Calculator Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Rich Item Cards Grid */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-ink-muted">
              Showing <strong className="text-ink">{displayCards.length}</strong> scrap items in{' '}
              <strong className="text-ink">{city}</strong>
            </p>
            {estimateSummary.totalItems > 0 && (
              <button
                type="button"
                onClick={resetEstimate}
                className="text-xs font-semibold text-ink-muted hover:text-status-cancelled inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Clear all
              </button>
            )}
          </div>

          {displayCards.length === 0 ? (
            <div className="bg-surface border border-border-subtle rounded-2xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-ink">No matching scrap items found</p>
              <p className="text-xs text-ink-muted">
                Try clearing your search term or switching to &ldquo;All Items&rdquo;.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {displayCards.map((card) => {
                const meta = CATEGORY_META[card.category] || CATEGORY_META.Paper;
                const Icon = meta.icon;
                const activeId = card.activeDoc?._id;
                const qty = activeId ? Number(quantities[activeId] || 0) : 0;
                const subtotal = Number((qty * card.price).toFixed(2));
                const shortUnit = card.unit === 'piece' ? 'pc' : card.unit;

                return (
                  <div
                    key={card.key}
                    className={`bg-surface border rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all ${
                      qty > 0
                        ? 'border-brand-600 ring-1 ring-brand-500/20 bg-brand-50/20 shadow-sm'
                        : 'border-border-subtle hover:border-border-strong shadow-xs'
                    } ${card.unavailable ? 'opacity-60' : ''}`}
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${meta.iconBg}`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${meta.badge}`}
                          >
                            {card.category === 'Appliances/E-Waste' ? 'E-Waste / Appliance' : card.category}
                          </span>
                          <h3 className="mt-1.5 text-sm font-bold text-ink leading-snug">
                            {card.name}
                          </h3>
                        </div>
                      </div>

                      {card.unavailable ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-red-50 text-status-cancelled border border-red-200 shrink-0">
                          <Ban className="w-3 h-3" /> Out
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 font-extrabold text-sm tabular-nums whitespace-nowrap shrink-0">
                          ₹{card.price}
                          <span className="text-[11px] font-semibold text-brand-700">
                            /{shortUnit}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* Working / Non-Working Segmented Switch (Appliances) */}
                    {card.type === 'appliance' && (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] font-semibold text-ink-muted">Condition</span>
                        {card.hasBoth ? (
                          <div className="inline-flex p-0.5 rounded-lg bg-surface-muted border border-border-subtle">
                            <button
                              type="button"
                              onClick={() => switchApplianceCondition(card, 'working')}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                                card.activeCondition === 'working'
                                  ? 'bg-brand-600 text-white shadow-xs'
                                  : 'text-ink-muted hover:text-ink'
                              }`}
                            >
                              Working
                            </button>
                            <button
                              type="button"
                              onClick={() => switchApplianceCondition(card, 'non-working')}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                                card.activeCondition === 'non-working'
                                  ? 'bg-amber-600 text-white shadow-xs'
                                  : 'text-ink-muted hover:text-ink'
                              }`}
                            >
                              Non-Working
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              card.activeCondition === 'working'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {card.activeCondition}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Quantity Stepper + Live Per-Item Subtotal */}
                    <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                      <div className="text-xs">
                        {qty > 0 ? (
                          <span className="font-bold text-brand-700 tabular-nums">
                            Est. ₹{subtotal}
                          </span>
                        ) : (
                          <span className="text-ink-muted">
                            Add qty ({card.unit})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustQty(activeId, -1)}
                          disabled={qty === 0 || card.unavailable}
                          aria-label={`Decrease ${card.name}`}
                          className="w-8 h-8 rounded-lg border border-border-subtle bg-surface flex items-center justify-center text-ink-secondary hover:bg-surface-muted disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm font-extrabold text-ink tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustQty(activeId, 1)}
                          disabled={card.unavailable}
                          aria-label={`Increase ${card.name}`}
                          className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center hover:bg-brand-700 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: Sticky "Your Scrap Estimate" Card (Desktop) */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">
          <div className="bg-surface border border-border-subtle rounded-3xl p-6 shadow-md space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-ink">Your Scrap Estimate</h2>
                <p className="text-xs text-ink-muted">{city} locked rate preview</p>
              </div>
              {estimateSummary.totalItems > 0 && (
                <button
                  type="button"
                  onClick={resetEstimate}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-btn border border-border-subtle text-xs font-semibold text-ink-muted hover:text-status-cancelled hover:border-red-200 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              )}
            </div>

            {estimateSummary.selected.length === 0 ? (
              <div className="rounded-2xl bg-surface-muted border border-dashed border-border-strong p-6 text-center space-y-2">
                <Scale className="w-7 h-7 text-ink-muted mx-auto" />
                <p className="text-xs text-ink-muted leading-relaxed">
                  Tap <strong className="text-ink">+</strong> on any scrap card to build your
                  estimate and lock your rate.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {estimateSummary.selected.map((row) => (
                  <div
                    key={row.rateCardId}
                    className="flex items-center justify-between text-xs py-2 border-b border-border-subtle last:border-0 gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-ink truncate">
                        {row.name}
                        {row.condition && row.condition !== 'standard'
                          ? ` (${row.condition})`
                          : ''}
                      </p>
                      <p className="text-ink-muted">
                        {row.quantity} {row.unit} × ₹{row.unitPrice}
                      </p>
                    </div>
                    <span className="font-extrabold text-ink tabular-nums shrink-0">
                      ₹{row.lineTotal}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-border-subtle space-y-2 text-xs">
              <div className="flex justify-between text-ink-muted">
                <span>Estimated Gross</span>
                <span className="font-bold text-ink tabular-nums">₹{estimateSummary.gross}</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Doorstep Convenience Fee</span>
                <span
                  className={`font-bold tabular-nums ${
                    estimateSummary.feeApplies ? 'text-amber-700' : 'text-brand-700'
                  }`}
                >
                  {estimateSummary.gross === 0
                    ? '—'
                    : estimateSummary.feeApplies
                      ? `-₹${estimateSummary.doorstepFee}`
                      : '₹0 (FREE)'}
                </span>
              </div>
              <div className="pt-3 border-t border-border-subtle flex items-baseline justify-between">
                <span className="text-sm font-bold text-ink">Estimated UPI Payout</span>
                <span
                  className={`text-3xl font-extrabold tabular-nums ${
                    estimateSummary.net < 0 ? 'text-status-cancelled' : 'text-brand-700'
                  }`}
                >
                  ₹{estimateSummary.gross === 0 ? 0 : estimateSummary.net}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-[11px] text-amber-900 leading-relaxed">
              <strong>₹150 Minimum Order Policy:</strong> Doorstep pickup is{' '}
              <strong>FREE</strong> on orders ≥ ₹150. Orders below ₹150 carry a flat{' '}
              <strong>₹50 doorstep fee</strong> (if total is below ₹50, the balance is settled via
              Admin UPI QR).
            </div>

            <button
              type="button"
              onClick={handleBookPickup}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-btn bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 transition-colors cursor-pointer shadow-sm"
            >
              Book Doorstep Pickup <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-ink-secondary">
              <span className="inline-flex items-center gap-1">
                <Scale className="w-3.5 h-3.5 text-brand-600" /> Digital Scale Weighing
              </span>
              <span className="inline-flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-brand-600" /> Instant UPI Payout
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-600" /> Verified Partners
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Estimate Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border-subtle px-4 py-3 shadow-xl">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-ink-muted">
              {estimateSummary.totalItems > 0
                ? `${estimateSummary.totalItems} item(s) • ${
                    estimateSummary.feeApplies ? 'incl. ₹50 fee' : 'FREE pickup'
                  }`
                : `${city} live rates`}
            </p>
            <p className="text-lg font-extrabold text-brand-700 tabular-nums leading-tight">
              ₹{estimateSummary.gross === 0 ? 0 : estimateSummary.net}
              <span className="text-xs font-medium text-ink-muted ml-1">est. UPI</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleBookPickup}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-btn bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 shadow-xs cursor-pointer shrink-0"
          >
            Book Pickup <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
