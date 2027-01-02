import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Phone,
  Recycle,
  ShieldCheck,
  Zap,
  Scale,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../lib/api';

export default function Login() {
  const { user, loading, authError, clearAuthError, sendOtp, verifyOtp, signInWithGoogle } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  const fromState = location.state?.from;
  const fromPath =
    typeof fromState === 'string'
      ? fromState
      : fromState?.pathname
        ? `${fromState.pathname}${fromState.search || ''}`
        : null;

  // Redirect automatically once AuthContext finishes syncing role with backend
  useEffect(() => {
    if (!loading && user) {
      const target = fromPath && fromPath !== '/login' ? fromPath : getRoleHomePath(user.role);
      navigate(target, { replace: true });
    }
  }, [user, loading, fromPath, navigate]);

  const displayError = localError || authError;

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLocalError('');
    clearAuthError();
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setLocalError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setSubmitting(true);
    try {
      await sendOtp(phone.trim());
      setStep('otp');
    } catch (err) {
      console.error('Send OTP Error:', err);
      setLocalError(err.message || 'Failed to send OTP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLocalError('');
    clearAuthError();
    if (otp.trim().length !== 6) {
      setLocalError('Enter the 6-digit OTP sent to your mobile number.');
      return;
    }
    setSubmitting(true);
    try {
      await verifyOtp(otp.trim());
      // Redirect happens in useEffect once backend returns user role
    } catch (err) {
      console.error('Verify OTP Error:', err);
      setLocalError(err.message || 'Invalid or expired OTP.');
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLocalError('');
    clearAuthError();
    setSubmitting(true);
    try {
      await signInWithGoogle();
      // Redirect happens in useEffect once backend returns user role
    } catch (err) {
      console.error('Google Sign-In Error:', err);
      setLocalError(err.message || 'Google sign-in failed.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center py-6 sm:py-10">
      <div className="w-full max-w-md bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <span className="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <Recycle className="w-6 h-6" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-ink tracking-tight">
              Sign in to Kabad<span className="text-brand-600">Uncle</span>
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Book doorstep pickups, track payouts, and download verified receipts.
            </p>
          </div>
          {fromPath && fromPath !== '/login' && (
            <p className="inline-block px-3 py-1 rounded-full bg-brand-50 border border-brand-100 text-[11px] font-semibold text-brand-700">
              Sign in to continue to {fromPath}
            </p>
          )}
        </div>

        {/* Clear Error State (including blocked accounts / failed firebase-login) */}
        {displayError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-status-cancelled flex items-start gap-2.5 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{displayError}</span>
          </div>
        )}

        {/* Phone OTP Form */}
        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label
                htmlFor="login-phone"
                className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5"
              >
                Mobile Number
              </label>
              <div className="flex items-center border border-border-strong rounded-btn overflow-hidden bg-surface focus-within:ring-2 focus-within:ring-brand-500 focus-within:border-brand-600 transition-all">
                <span className="px-3.5 py-3 bg-surface-muted text-sm font-semibold text-ink-secondary border-r border-border-subtle">
                  +91
                </span>
                <input
                  id="login-phone"
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="98765 43210"
                  className="w-full px-3.5 py-3 text-sm font-medium outline-none bg-transparent text-ink"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Phone className="w-4 h-4" />
              )}
              {submitting ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label
                htmlFor="login-otp"
                className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5"
              >
                6-digit OTP sent to +91 {phone}
              </label>
              <input
                id="login-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="• • • • • •"
                className="w-full px-3.5 py-3 text-center tracking-[0.4em] text-xl font-extrabold border border-border-strong rounded-btn outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-600 bg-surface text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-btn bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              {submitting ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setOtp('');
                setLocalError('');
                clearAuthError();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Change phone number
            </button>
          </form>
        )}

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border-subtle" />
          <span className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
            OR
          </span>
          <div className="flex-1 h-px bg-border-subtle" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={submitting}
          className="w-full py-3 px-4 rounded-btn bg-surface border border-border-strong text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60 flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Continue with Google
        </button>

        {/* Trust Footer */}
        <div className="pt-4 border-t border-border-subtle flex items-center justify-center gap-4 text-[11px] font-medium text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-brand-600" /> Digital Scale
          </span>
          <span className="inline-flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-brand-600" /> Instant UPI
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-600" /> Role-Protected
          </span>
        </div>

        {/* Required by Firebase Phone Auth invisible reCAPTCHA */}
        <div id="recaptcha-container" />
      </div>
    </div>
  );
}
