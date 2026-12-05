import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isClientFirebaseConfigured } from '../lib/firebase';

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
  } = useAuth();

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

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      setError('Enter your email address above to receive a password reset link.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await resetPassword(email.trim());
      setNotice('Password reset email sent. Please check your inbox.');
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="auth-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Sign in to CivicLens AI
            </h2>
            <p className="text-xs text-slate-500">
              Report issues, support nearby complaints, and verify repairs.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close sign in dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {notice}
            </div>
          )}

          {!isClientFirebaseConfigured ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              Firebase Authentication is not configured in the client build. Set{' '}
              <code>VITE_FIREBASE_*</code> environment variables and rebuild.
            </div>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
              >
                Continue with Google
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="mx-3 shrink text-xs text-slate-400">or</span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <form onSubmit={handleFirebaseEmail} className="space-y-2.5">
                {mode === 'signup' && (
                  <input
                    type="text"
                    placeholder="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-civic-500 focus:outline-none"
                  />
                )}
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-civic-500 focus:outline-none"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-civic-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] w-full rounded-lg bg-civic-500 px-4 py-2 text-sm font-medium text-white hover:bg-civic-600 disabled:opacity-60"
                >
                  {mode === 'signin' ? 'Sign in with Email' : 'Create Account'}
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
                  className="font-medium text-civic-600 hover:underline"
                >
                  {mode === 'signin'
                    ? 'Need an account? Sign up'
                    : 'Already have an account? Sign in'}
                </button>

                {mode === 'signin' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleReset}
                    className="text-slate-500 hover:text-slate-700 hover:underline"
                  >
                    Forgot password?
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
