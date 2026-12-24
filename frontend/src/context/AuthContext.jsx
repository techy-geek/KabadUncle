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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        localStorage.removeItem('accessToken');
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      const fallbackUser = {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        name: firebaseUser.displayName || 'User',
        email: firebaseUser.email,
        phone: firebaseUser.phoneNumber || '',
        role: 'customer',
      };

      if (!API_V1_BASE) {
        if (active) {
          setUser(fallbackUser);
          setLoading(false);
        }
        return;
      }

      try {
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
          throw new Error(envelope?.message || `Auth failed (${res.status})`);
        }

        const payload = envelope?.data || envelope;
        const accessToken = payload?.accessToken;
        if (accessToken) {
          localStorage.setItem('accessToken', accessToken);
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
        }
      } catch (err) {
        console.error('Backend firebase-login failed:', err);
        if (active) setUser(fallbackUser);
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const sendOtp = async (phone10Digits) => {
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
    if (!window.confirmationResult) {
      throw new Error('Please request an OTP first.');
    }
    const result = await window.confirmationResult.confirm(otpCode);
    return result.user;
  };

  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  };

  const logout = async () => {
    await signOut(auth);
    localStorage.removeItem('accessToken');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, sendOtp, verifyOtp, signInWithGoogle, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);