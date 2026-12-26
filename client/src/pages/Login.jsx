import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { BookOpen, Loader2, LogOut } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(mode, email, password) {
  const errors = {};
  if (!email.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Enter a valid email';
  }
  if (!password) {
    errors.password = 'Password is required';
  } else if (mode === 'signup' && password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }
  return errors;
}

const inputClass =
  'mt-1.5 min-h-11 w-full rounded-control border bg-surface px-3 text-base text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20';

export default function Login() {
  const { user, loading, login, signup, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/';

  function switchMode(nextMode) {
    setMode(nextMode);
    setErrors({});
    setServerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate(mode, email, password);
    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signup(email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    setServerError('');
    setSubmitting(true);
    try {
      await logout();
    } catch (err) {
      setServerError(err.message || 'Could not log out. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section role="status" className="mt-10 flex flex-col items-center text-center text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
        <p className="mt-3 text-sm">Checking your session...</p>
      </section>
    );
  }

  if (user) {
    return (
      <section className="mx-auto mt-6 max-w-sm">
        <div className="rounded-card border border-border bg-surface p-6 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <span className="text-xl font-semibold" aria-hidden="true">
              {user.email.charAt(0).toUpperCase()}
            </span>
          </div>
          <h1 className="mt-4 text-xl font-semibold">Your account</h1>
          <p className="mt-1 break-all text-sm text-muted">{user.email}</p>
          {serverError && (
            <p
              role="alert"
              className="mt-4 rounded-control border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
            >
              {serverError}
            </p>
          )}
          <button
            type="button"
            onClick={handleLogout}
            disabled={submitting}
            className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-control border border-border bg-surface px-4 text-sm font-semibold text-danger transition-colors disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Logging out...' : 'Log out'}
          </button>
        </div>
      </section>
    );
  }

  const isSignup = mode === 'signup';
  const submitLabel = submitting ? (isSignup ? 'Signing up...' : 'Logging in...') : isSignup ? 'Sign up' : 'Log in';

  return (
    <section className="mx-auto mt-6 max-w-sm">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <BookOpen className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">Welcome to Sift</h1>
        <p className="mt-1 text-sm text-muted">Save YouTube videos and learn without distractions.</p>
      </div>

      <div className="mt-6 rounded-card border border-border bg-surface p-5 shadow-card">
        <div role="tablist" aria-label="Account mode" className="grid grid-cols-2 gap-1 rounded-control bg-bg p-1">
          {[
            { id: 'login', label: 'Log in' },
            { id: 'signup', label: 'Sign up' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => switchMode(tab.id)}
              className={`min-h-11 rounded-control px-3 text-sm font-semibold transition-colors ${
                mode === tab.id ? 'bg-surface text-accent shadow-card' : 'text-muted'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="email" className="block text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              enterKeyHint="next"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={`${inputClass} ${errors.email ? 'border-danger' : 'border-border'}`}
            />
            {errors.email && (
              <p id="email-error" className="mt-1.5 text-sm text-danger">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              enterKeyHint="go"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className={`${inputClass} ${errors.password ? 'border-danger' : 'border-border'}`}
            />
            {errors.password && (
              <p id="password-error" className="mt-1.5 text-sm text-danger">
                {errors.password}
              </p>
            )}
            {isSignup && !errors.password && (
              <p className="mt-1.5 text-sm text-muted">Use at least 8 characters.</p>
            )}
          </div>

          {serverError && (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
            >
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-11 w-full rounded-control bg-accent px-4 text-sm font-semibold text-white transition-colors disabled:opacity-60"
          >
            {submitLabel}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          {isSignup ? 'Already have an account?' : 'New to Sift?'}{' '}
          <button
            type="button"
            onClick={() => switchMode(isSignup ? 'login' : 'signup')}
            className="inline-flex min-h-11 items-center px-1 font-semibold text-accent"
          >
            {isSignup ? 'Log in' : 'Sign up'}
          </button>
        </p>
      </div>
    </section>
  );
}
