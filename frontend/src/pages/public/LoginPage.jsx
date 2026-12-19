export function LoginPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Sign in to Scrapwale Bhaiya</h1>
        <p className="mt-1 text-sm text-slate-600">
          Authenticate via Phone OTP or Google OAuth 2.0 (Firebase Auth).
        </p>
        <div className="mt-6 space-y-3">
          <button
            type="button"
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Continue with Phone OTP
          </button>
          <button
            type="button"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Continue with Google
          </button>
        </div>
      </div>
    </section>
  );
}

