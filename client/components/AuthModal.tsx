import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isClientFirebaseConfigured } from '../lib/firebase';
import { STRINGS } from '../lib/i18n';

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    language,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
  } = useAuth();

  const a = STRINGS[language].auth;

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleFirebaseEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'signup') {
        await registerWithEmail(name, email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async (useRedirect = false) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await loginWithGoogle(useRedirect);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (msg.includes('unauthorized-domain')) {
        setError(
          `Domain (${window.location.hostname}) must be added to Firebase Console -> Authentication -> Settings -> Authorized domains.`
        );
      } else if (msg.includes('operation-not-allowed')) {
        setError(
          'Enable Google Sign-In in Firebase Console -> Authentication -> Sign-in method.'
        );
      } else if (msg.includes('popup-closed-by-user')) {
        setError(
          'Google Sign-In popup closed before completing. Tap "Sign in with Google via page redirect" below.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      setError('Enter your email address above first.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await resetPassword(email.trim());
      setNotice('Password reset email sent.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send reset email.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id="auth-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              {a.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {a.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              {notice}
            </div>
          )}

          {!isClientFirebaseConfigured ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              Firebase Authentication is not configured in this build.
            </div>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleGoogle(false)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                {a.googleBtn}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleGoogle(true)}
                className="w-full text-center text-xs font-medium text-civic-500 hover:underline dark:text-blue-400"
              >
                {a.googleRedirectBtn}
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
                <span className="mx-3 shrink text-xs text-slate-400">
                  {a.orDivider}
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
              </div>

              <form onSubmit={handleFirebaseEmail} className="space-y-2.5">
                {mode === 'signup' && (
                  <input
                    type="text"
                    placeholder={a.namePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-civic-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                )}
                <input
                  type="email"
                  placeholder={a.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-civic-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <input
                  type="password"
                  placeholder={a.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-civic-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] w-full rounded-lg bg-civic-500 px-4 py-2 text-sm font-medium text-white hover:bg-civic-600 disabled:opacity-60 dark:bg-civic-400 dark:text-slate-950"
                >
                  {mode === 'signin' ? a.signInEmail : a.createAccount}
                </button>
              </form>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'signin' ? 'signup' : 'signin');
                    setError(null);
                    setNotice(null);
                  }}
                  className="font-medium text-civic-500 hover:underline dark:text-blue-400"
                >
                  {mode === 'signin' ? a.needAccount : a.haveAccount}
                </button>

                {mode === 'signin' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleReset}
                    className="text-slate-500 hover:text-slate-700 hover:underline dark:text-slate-400"
                  >
                    {a.forgotPassword}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
