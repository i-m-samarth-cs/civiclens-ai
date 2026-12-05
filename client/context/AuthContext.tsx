import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { SupportedLanguage, UserProfile } from '@shared/types';
import { apiFetch, getStoredToken, setStoredToken } from '../lib/api';
import {
  firebaseEmailSignIn,
  firebaseEmailSignUp,
  firebaseGoogleSignIn,
  firebasePasswordReset,
  firebaseSignOut,
  isClientFirebaseConfigured,
  subscribeFirebaseToken,
} from '../lib/firebase';

export interface PublicRuntimeConfig {
  firebaseConfigured: boolean;
  geminiConfigured: boolean;
  duplicateRadiusMeters: number;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  language: SupportedLanguage;
  runtimeConfig: PublicRuntimeConfig | null;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  loginWithGoogle: (useRedirect?: boolean) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const LANG_STORAGE_KEY = 'civiclens_lang';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [runtimeConfig, setRuntimeConfig] = useState<PublicRuntimeConfig | null>(
    null
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'hi' || saved === 'mr') return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/me');
      setUser(res.user);
      if (res.user.preferredLanguage) {
        setLanguageState(res.user.preferredLanguage);
      }
    } catch {
      setStoredToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<PublicRuntimeConfig>('/api/config/public')
      .then((cfg) => {
        if (active) setRuntimeConfig(cfg);
      })
      .catch(() => {});

    const unsubscribe = subscribeFirebaseToken(async (fbUser, token) => {
      if (!active) return;
      if (fbUser && token) {
        setStoredToken(token);
        await refreshMe();
      } else {
        setStoredToken(null);
        setUser(null);
      }
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshMe]);

  const setLanguage = useCallback(async (lang: SupportedLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    if (getStoredToken()) {
      try {
        await apiFetch('/api/auth/language', {
          method: 'PATCH',
          body: JSON.stringify({ preferredLanguage: lang }),
        });
      } catch {
        // ignore offline
      }
    }
  }, []);

  const loginWithGoogle = useCallback(async (useRedirect = false) => {
    if (!isClientFirebaseConfigured) {
      throw new Error('Firebase Web Auth is not configured.');
    }
    const idToken = await firebaseGoogleSignIn(useRedirect);
    if (idToken) {
      setStoredToken(idToken);
      await refreshMe();
      setAuthModalOpen(false);
    }
  }, [refreshMe]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const idToken = await firebaseEmailSignIn(email, password);
      setStoredToken(idToken);
      await refreshMe();
      setAuthModalOpen(false);
    },
    [refreshMe]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const idToken = await firebaseEmailSignUp(name, email, password);
      setStoredToken(idToken);
      await refreshMe();
      setAuthModalOpen(false);
    },
    [refreshMe]
  );

  const resetPassword = useCallback(async (email: string) => {
    await firebasePasswordReset(email);
  }, []);

  const logout = useCallback(async () => {
    setStoredToken(null);
    setUser(null);
    await firebaseSignOut().catch(() => {});
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        language,
        runtimeConfig,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        setLanguage,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
