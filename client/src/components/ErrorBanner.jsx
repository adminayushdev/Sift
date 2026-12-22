import { AlertCircle } from 'lucide-react';

export function ErrorBanner({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-control border border-danger/30 bg-danger/5 px-3 py-2.5 text-sm text-danger"
    >
      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="flex-1">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-11 shrink-0 rounded-control px-3 font-semibold underline"
        >
          Retry
        </button>
      )}
    </div>
  );
}
