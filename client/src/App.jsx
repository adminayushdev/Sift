import { Route, Routes } from 'react-router';
import { AppHeader } from './components/AppHeader.jsx';
import { BottomNav } from './components/BottomNav.jsx';
import { ComingSoonModal } from './components/ComingSoonModal.jsx';
import { useIsMobile } from './lib/useIsMobile.js';
import Login from './pages/Login.jsx';
import Library from './pages/Library.jsx';
import Playlists from './pages/Playlists.jsx';
import Player from './pages/Player.jsx';

export default function App() {
  const isMobile = useIsMobile();

  return (
    <>
      {!isMobile && <ComingSoonModal />}
      <div
        aria-hidden={isMobile ? undefined : true}
        inert={isMobile ? undefined : true}
        className="min-h-dvh bg-bg text-text"
      >
        <AppHeader />
        <main className="mx-auto max-w-md px-page pb-24 pt-4">
          <Routes>
            <Route path="/" element={<Library />} />
            <Route path="/login" element={<Login />} />
            <Route path="/playlists" element={<Playlists />} />
            <Route path="/watch/:videoId" element={<Player />} />
          </Routes>
        </main>
        <BottomNav />
      </div>
    </>
  );
}
