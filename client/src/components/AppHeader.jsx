import { Link } from 'react-router';
import { BookOpen, UserRound } from 'lucide-react';

export function AppHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex max-w-md items-center justify-between px-page py-2">
        <Link to="/" className="flex min-h-11 items-center gap-2 font-semibold text-text">
          <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
          <span>Sift</span>
        </Link>
        <Link
          to="/login"
          aria-label="Account"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent transition-colors"
        >
          <UserRound className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
