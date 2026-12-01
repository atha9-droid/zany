import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type Mode = 'signin' | 'register' | 'reset';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    requestPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const formatAuthError = (err: any) => {
    const code = err?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In below for immediate access.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in popup was closed before completing.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Invalid email or password.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account already exists with this email.';
    }
    return err?.message || 'Authentication could not be completed.';
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode !== 'reset' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else if (mode === 'register') {
        if (name.trim().length < 2) {
          setError('Enter your display name (at least 2 characters).');
          setSubmitting(false);
          return;
        }
        await registerWithEmail(name, email, password);
      } else {
        await requestPasswordReset(email);
        setNotice('Password recovery email sent if an account matches that address.');
      }
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111019]/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ZanFest Account Authentication"
    >
      <div className="w-full max-w-md bg-white border border-[#E6E4EE] shadow-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-mono text-violet-700 mb-1">ZanFest Account</p>
            <h2 className="text-2xl font-display font-semibold text-[#111019]">
              {mode === 'signin'
                ? 'Sign in to your workspace'
                : mode === 'register'
                ? 'Create your member profile'
                : 'Reset your password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="w-9 h-9 inline-flex items-center justify-center text-[#6B6780] hover:text-[#111019]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="w-full px-4 py-2.5 bg-[#111019] text-white text-sm font-medium hover:bg-violet-700 transition-colors disabled:opacity-60 mb-5"
        >
          Continue with Google
        </button>

        <div className="flex items-center gap-3 text-xs text-[#6B6780] mb-5">
          <div className="h-px flex-1 bg-[#E6E4EE]" />
          <span>or use email</span>
          <div className="h-px flex-1 bg-[#E6E4EE]" />
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#111019] mb-1.5">
                Display Name
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
                placeholder="Alex Rivera"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#111019] mb-1.5">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
              placeholder="you@example.com"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-[#111019] mb-1.5"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
                placeholder="Minimum 6 characters"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-4 py-2.5 bg-violet-700 text-white text-sm font-medium hover:bg-violet-800 transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Working...'
              : mode === 'signin'
              ? 'Sign In with Email'
              : mode === 'register'
              ? 'Create Account'
              : 'Send Recovery Link'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#E6E4EE] flex items-center justify-between text-xs text-[#4B485E]">
          {mode === 'signin' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className="hover:text-violet-700 underline underline-offset-4"
              >
                Create an account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError(null);
                }}
                className="hover:text-violet-700 underline underline-offset-4"
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className="hover:text-violet-700 underline underline-offset-4"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
