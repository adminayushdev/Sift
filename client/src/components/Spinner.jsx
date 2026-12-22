import { Loader2 } from 'lucide-react';

export function Spinner({ label = 'Loading...' }) {
  return (
    <div role="status" className="flex flex-col items-center py-12 text-muted">
      <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
      <p className="mt-3 text-sm">{label}</p>
    </div>
  );
}
