import { Loader2, Phone, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { sendOtp, verifyOtp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setSubmitting(true);
    try {
      await sendOtp(phone.trim());
      setStep('otp');
    } catch (err) {
      console.error('Send OTP Error:', err);
      setError(err.message || 'Failed to send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (otp.trim().length !== 6) {
      setError('Enter the 6-digit OTP sent to your phone.');
      return;
    }
    setSubmitting(true);
    try {
      await verifyOtp(otp.trim());
      navigate('/dashboard');
    } catch (err) {
      console.error('Verify OTP Error:', err);
      setError(err.message || 'Invalid or expired OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      console.error('Google Sign-In Error:', err);
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-surface border border-border-subtle rounded-card p-6 sm:p-8 shadow-xs">
      <h1 className="text-2xl font-bold text-ink">Sign in to Scrapwale Bhaiya</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Book doorstep pickups, track earnings, and download digital receipts.
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-btn bg-red-50 border border-red-200 text-xs text-status-cancelled">
          {error}
        </div>
      )}

      {step === 'phone' ? (
        <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Mobile Number</label>
            <div className="flex items-center border border-border-subtle rounded-btn overflow-hidden focus-within:ring-2 focus-within:ring-brand-500">
              <span className="px-3 py-2.5 bg-surface-muted text-sm text-ink-muted border-r border-border-subtle">
                +91
              </span>
              <input
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="9876543210"
                className="w-full px-3 py-2.5 text-sm outline-none bg-surface"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Phone className="w-4 h-4" />}
            Send OTP
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Enter 6-digit OTP sent to +91 {phone}
            </label>
            <input
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="w-full px-3 py-2.5 text-center tracking-widest text-lg font-semibold border border-border-subtle rounded-btn outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-btn bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            Verify & Continue
          </button>

          <button
            type="button"
            onClick={() => {
              setStep('phone');
              setOtp('');
              setError('');
            }}
            className="w-full text-xs text-ink-muted hover:text-ink underline cursor-pointer"
          >
            Change phone number
          </button>
        </form>
      )}

      <div className="my-5 flex items-center gap-3">
        <div className="flex-1 h-px bg-border-subtle" />
        <span className="text-xs text-ink-muted">OR</span>
        <div className="flex-1 h-px bg-border-subtle" />
      </div>

      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={submitting}
        className="w-full py-2.5 px-4 rounded-btn bg-surface border border-border-subtle text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-60 cursor-pointer"
      >
        Continue with Google (Gmail)
      </button>

      {/* Required by Firebase Phone Auth invisible reCAPTCHA */}
      <div id="recaptcha-container" />
    </div>
  );
}