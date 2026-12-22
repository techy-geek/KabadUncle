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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

    useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const idToken = await firebaseUser.getIdToken();
          const res = await axiosClient.post('/auth/firebase-login', {
            idToken,
            name: firebaseUser.displayName || 'Scrapwale User',
          });
          const { user: dbUser, accessToken, refreshToken } = res.data.data;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', refreshToken);
          setUser({ ...dbUser, id: dbUser._id });
        } catch (err) {
          console.error('Backend login sync failed:', err);
          setUser(null);
        }
      } else {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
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
    localStorage.removeItem('refreshToken');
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