import { NavLink, Route, Routes } from 'react-router';
import { BookOpen, LibraryBig, ListVideo, LogIn } from 'lucide-react';
import Login from './pages/Login.jsx';
import Library from './pages/Library.jsx';
import Playlists from './pages/Playlists.jsx';
import Player from './pages/Player.jsx';

const navItems = [
  { to: '/', label: 'Library', icon: LibraryBig, end: true },
  { to: '/playlists', label: 'Playlists', icon: ListVideo },
  { to: '/login', label: 'Login', icon: LogIn },
];

export default function App() {
  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <span className="flex items-center gap-2 font-semibold">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            Sift
          </span>
          <nav className="flex items-center gap-1" aria-label="Main">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Library />} />
          <Route path="/login" element={<Login />} />
          <Route path="/playlists" element={<Playlists />} />
          <Route path="/watch/:videoId" element={<Player />} />
        </Routes>
      </main>
    </div>
  );
}
