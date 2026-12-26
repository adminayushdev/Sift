import { NavLink, useLocation } from 'react-router';
import { LibraryBig, ListVideo, UserRound } from 'lucide-react';

const tabs = [
  { to: '/', label: 'Library', icon: LibraryBig, end: true },
  { to: '/playlists', label: 'Playlists', icon: ListVideo, end: false },
  { to: '/account', label: 'Account', icon: UserRound, end: false },
];

export function BottomNav() {
  const { pathname } = useLocation();

  if (pathname === '/login' || pathname.startsWith('/watch/')) {
    return null;
  }

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3 px-2">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-control py-2 text-xs font-medium transition-colors ${
                  isActive ? 'text-accent' : 'text-muted'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
