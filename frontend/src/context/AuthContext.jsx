import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { API_V1_BASE } from '../lib/api';

const AuthContext = createContext(null);

function formatAuthError(err) {
  const msg = String(err?.message || '');
  if (/block/i.test(msg)) {
    return 'Your account has been blocked. Please contact KabadUncle support.';
  }
  return msg || 'Unable to verify your session with KabadUncle servers. Please try again.';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      // Local-only dev fallback when VITE_API_BASE_URL is intentionally unset
      if (!API_V1_BASE) {
        if (active) {
          setAuthError('');
          setUser({
            id: firebaseUser.uid,
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || 'User',
            email: firebaseUser.email,
            phone: firebaseUser.phoneNumber || '',
            role: 'customer',
          });
          setLoading(false);
        }
        return;
      }

      try {
        setAuthError('');
        const idToken = await firebaseUser.getIdToken();
        const preferredLanguage = localStorage.getItem('preferredLanguage') || 'en';

        const res = await fetch(`${API_V1_BASE}/auth/firebase-login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idToken,
            name: firebaseUser.displayName || 'User',
            preferredLanguage,
          }),
        });

        const envelope = await res.json().catch(() => ({}));
        if (!res.ok) {
          const message =
            res.status === 403
              ? envelope?.message || 'Your account has been blocked.'
              : envelope?.message || `Sign-in failed (${res.status}).`;
          throw new Error(message);
        }

        const payload = envelope?.data || envelope;
        const accessToken = payload?.accessToken;
        const refreshToken = payload?.refreshToken;
        if (!accessToken) {
          throw new Error('Authentication server did not return an access token.');
        }

        localStorage.setItem('accessToken', accessToken);
        if (refreshToken) {
          localStorage.setItem('refreshToken', refreshToken);
        }

        const dbUser = payload?.user || payload;
        const rawRole = String(dbUser?.role || 'customer').toLowerCase();

        if (active) {
          setUser({
            id: dbUser?._id || dbUser?.id || firebaseUser.uid,
            uid: firebaseUser.uid,
            name: dbUser?.name || firebaseUser.displayName || 'User',
            email: dbUser?.email || firebaseUser.email,
            phone: dbUser?.phone || firebaseUser.phoneNumber || '',
            preferredLanguage: dbUser?.preferredLanguage || preferredLanguage,
            role: rawRole === 'user' ? 'customer' : rawRole,
          });
          setAuthError('');
        }
      } catch (err) {
        console.error('Backend firebase-login failed:', err);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        if (active) {
          setUser(null);
          setAuthError(formatAuthError(err));
        }
        await signOut(auth).catch(() => {});
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const clearAuthError = () => setAuthError('');

  const sendOtp = async (phone10Digits) => {
    setAuthError('');
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
    }
    const confirmationResult = await signInWithPhoneNumber(
      auth,
      `+91${phone10Digits}`,
      window.recaptchaVerifier
    );
    window.confirmationResult = confirmationResult;
  };

  const verifyOtp = async (otpCode) => {
    setAuthError('');
    if (!window.confirmationResult) {
      throw new Error('Please request an OTP first.');
    }
    const result = await window.confirmationResult.confirm(otpCode);
    return result.user;
  };

  const signInWithGoogle = async () => {
    setAuthError('');
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  };

  const logout = async () => {
    await signOut(auth).catch(() => {});
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setAuthError('');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        clearAuthError,
        sendOtp,
        verifyOtp,
        signInWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
