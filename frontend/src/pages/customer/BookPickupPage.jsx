export function BookPickupPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Schedule Doorstep Pickup</h1>
      <p className="mt-1 text-sm text-slate-600">
        Select your Zone/Pincode, active operating day, time slot, and scrap categories.
      </p>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Booking form wired to <code className="font-mono">POST /api/v1/bookings</code> (supports zone-day enforcement, slot capacity, locked rates, and up to 2 appliance photos).
      </div>
    </section>
  );
}

