import { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { Eye, EyeOff, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { auth, getFriendlyAuthError, googleProvider } from '../lib/firebase';

export type AuthMode = 'signin' | 'signup' | 'reset';

interface AuthModalProps {
  initialMode?: AuthMode;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthModal({
  initialMode = 'signin',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfoMessage(null);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);
    setGoogleBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess('Welcome back — cloud sync is ready.');
      onClose();
    } catch (err) {
      const mapped = getFriendlyAuthError(err);
      if (mapped.message) {
        setError(mapped.message);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const cleanEmail = email.trim();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        setInfoMessage('Password reset email sent. Check your inbox (and spam folder) for the link.');
      } catch (err) {
        const mapped = getFriendlyAuthError(err);
        setError(mapped.message || 'Could not send reset email right now.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Please enter a password with at least 6 characters.');
      return;
    }

    if (mode === 'signup') {
      const cleanName = name.trim();
      if (!cleanName) {
        setError('Please tell us what name to show in your recipe box.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Those passwords do not match. Please double-check them.');
        return;
      }

      setSubmitting(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, {
          displayName: cleanName.slice(0, 80),
        });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // User can resend verification from the banner if rate-limited or delayed
        }
        onSuccess('Account created! Please check your email to verify and unlock cloud sync.');
        onClose();
      } catch (err) {
        const mapped = getFriendlyAuthError(err);
        setError(mapped.message || 'Could not create your account right now.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Sign in
    setSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      if (cred.user.emailVerified) {
        onSuccess('Welcome back — cloud sync is ready.');
      } else {
        onSuccess('Signed in. Verify your email from the banner above to enable cloud sync.');
      }
      onClose();
    } catch (err) {
      const mapped = getFriendlyAuthError(err);
      setError(mapped.message || 'Could not sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-espresso/55 backdrop-blur-sm sm:p-6 animate-soft-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-milk rounded-t-3xl sm:rounded-3xl border border-walnut-line shadow-[0_24px_60px_-24px_rgba(42,30,22,0.34)] overflow-hidden animate-sheet-up max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-6 pt-5 pb-4 flex items-start justify-between gap-4 border-b border-walnut-line/80 bg-cream/60">
          <div>
            <div className="font-display-soft text-xs text-roast mb-0.5">
              Cupboard &amp; Crumb
            </div>
            <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-espresso leading-tight">
              {mode === 'signin'
                ? 'Welcome back'
                : mode === 'signup'
                  ? 'Create your recipe box'
                  : 'Reset your password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="min-h-[38px] min-w-[38px] -mr-2 rounded-xl flex items-center justify-center text-umber hover:bg-oat cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Mode Tabs */}
          {mode !== 'reset' && (
            <div
              className="grid grid-cols-2 p-1 rounded-xl bg-oat gap-1"
              role="tablist"
              aria-label="Account mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => switchMode('signin')}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-milk text-espresso shadow-sm'
                    : 'text-umber hover:text-espresso'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-milk text-espresso shadow-sm'
                    : 'text-umber hover:text-espresso'
                }`}
              >
                Create account
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#F8E9E6] text-[#7A241C] text-xs sm:text-[13px] leading-relaxed border border-[#EBCBC5]"
            >
              {error}
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="p-3 rounded-xl bg-sage-soft text-sage text-xs sm:text-[13px] leading-relaxed border border-sage/20"
            >
              {infoMessage}
            </div>
          )}

          {/* Google Sign-In Button */}
          {mode !== 'reset' && (
            <>
              <button
                type="button"
                disabled={googleBusy || submitting}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[44px] px-4 rounded-xl bg-cream hover:bg-oat border border-walnut-line text-sm font-medium text-espresso flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{googleBusy ? 'Opening Google...' : 'Continue with Google'}</span>
              </button>

              <div className="flex items-center gap-3 text-[11px] text-muted">
                <span className="flex-1 h-px bg-walnut-line" />
                <span>or with email</span>
                <span className="flex-1 h-px bg-walnut-line" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-espresso mb-1.5">
                  Your name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Maya"
                    className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-espresso mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-espresso">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs text-roast hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                    className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-muted hover:text-espresso cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-confirm" className="block text-xs font-semibold text-espresso mb-1.5">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || googleBusy}
              className="w-full min-h-[46px] rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 mt-1"
            >
              {submitting
                ? mode === 'signin'
                  ? 'Signing in...'
                  : mode === 'signup'
                    ? 'Creating account...'
                    : 'Sending link...'
                : mode === 'signin'
                  ? 'Sign in'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Send reset link'}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="w-full min-h-[40px] text-xs font-medium text-umber hover:text-espresso cursor-pointer"
              >
                Back to sign in
              </button>
            )}
          </form>

          <div className="pt-2 border-t border-walnut-line/70 flex items-center justify-between gap-2 text-xs text-muted">
            <span>Prefer to look around first?</span>
            <button
              type="button"
              onClick={onClose}
              className="font-medium text-espresso hover:text-roast underline underline-offset-4 cursor-pointer"
            >
              Continue as guest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
