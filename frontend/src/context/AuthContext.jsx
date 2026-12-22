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
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'User',
          email: firebaseUser.email,
          phone: firebaseUser.phoneNumber,
          role: 'customer', // Later: replace with role returned from your friend's Express /api/auth/me endpoint
        });
      } else {
        setUser(null);
      }
      setLoading(false);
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