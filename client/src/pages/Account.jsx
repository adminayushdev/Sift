import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Loader2, LogOut } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';

export default function Account() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  if (loading) {
    return (
      <section role="status" className="mt-10 flex flex-col items-center text-center text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
        <p className="mt-3 text-sm">Checking your session...</p>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  async function handleLogout() {
    setServerError('');
    setSubmitting(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Could not log out. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto mt-6 max-w-sm">
      <h1 className="text-xl font-semibold">Account</h1>
      <div className="mt-4 rounded-card border border-border bg-surface p-6 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <span className="text-xl font-semibold" aria-hidden="true">
            {user.email.charAt(0).toUpperCase()}
          </span>
        </div>
        <p className="mt-4 break-all text-sm text-muted">{user.email}</p>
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
