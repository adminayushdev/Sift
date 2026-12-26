import { Navigate, Route, Routes, useLocation } from 'react-router';
import { Loader2 } from 'lucide-react';
import { AppHeader } from './components/AppHeader.jsx';
import { BottomNav } from './components/BottomNav.jsx';
import { ComingSoonModal } from './components/ComingSoonModal.jsx';
import { AuthProvider, useAuth } from './lib/auth.jsx';
import { useIsMobile } from './lib/useIsMobile.js';
import Account from './pages/Account.jsx';
import Login from './pages/Login.jsx';
import Library from './pages/Library.jsx';
import PlaylistDetail from './pages/PlaylistDetail.jsx';
import Playlists from './pages/Playlists.jsx';
import Player from './pages/Player.jsx';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div role="status" className="flex flex-col items-center py-16 text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
        <p className="mt-3 text-sm">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

export default function App() {
  const isMobile = useIsMobile();

  return (
    <AuthProvider>
      {!isMobile && <ComingSoonModal />}
      <div
        aria-hidden={isMobile ? undefined : true}
        inert={isMobile ? undefined : true}
        className="min-h-dvh bg-bg text-text"
      >
        <AppHeader />
        <main className="mx-auto max-w-md px-page pb-24 pt-4">
          <Routes>
            <Route
              path="/"
              element={
                <RequireAuth>
                  <Library />
                </RequireAuth>
              }
            />
            <Route path="/login" element={<Login />} />
            <Route
              path="/account"
              element={
                <RequireAuth>
                  <Account />
                </RequireAuth>
              }
            />
            <Route
              path="/playlists"
              element={
                <RequireAuth>
                  <Playlists />
                </RequireAuth>
              }
            />
            <Route
              path="/playlists/:id"
              element={
                <RequireAuth>
                  <PlaylistDetail />
                </RequireAuth>
              }
            />
            <Route
              path="/watch/:videoId"
              element={
                <RequireAuth>
                  <Player />
                </RequireAuth>
              }
            />
          </Routes>
        </main>
        <BottomNav />
      </div>
    </AuthProvider>
  );
}
