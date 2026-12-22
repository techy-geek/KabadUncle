import { axiosClient } from '../api/axiosClient';
import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

const AuthContext = createContext(null);

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, '') || '';
// Update this path if your friend's backend route uses a different name (e.g. '/auth/firebase' or '/auth/login')
const AUTH_SYNC_PATH = '/auth/sync';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        localStorage.removeItem('backend_token');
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
        phone: firebaseUser.phoneNumber,
        role: 'customer',
      };

      if (!API_BASE_URL) {
        if (active) {
          setUser(fallbackUser);
          setLoading(false);
        }
        return;
      }

      try {
        const idToken = await firebaseUser.getIdToken();

        const res = await fetch(`${API_BASE_URL}${AUTH_SYNC_PATH}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            idToken,
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || 'User',
            email: firebaseUser.email || null,
            phone: firebaseUser.phoneNumber || null,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Auth sync failed (${res.status})`);
        }

        const data = await res.json();
        const backendToken = data.token || data.accessToken || data.data?.token;
        if (backendToken) {
          localStorage.setItem('backend_token', backendToken);
        }

        const dbUser = data.user || data.data?.user || data;

        if (active) {
          setUser({
            id: dbUser._id || dbUser.id || firebaseUser.uid,
            uid: firebaseUser.uid,
            name: dbUser.name || firebaseUser.displayName || 'User',
            email: dbUser.email || firebaseUser.email,
            phone: dbUser.phone || firebaseUser.phoneNumber,
            role: dbUser.role || 'customer',
          });
        }
      } catch (err) {
        console.error('Backend auth sync failed:', err);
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