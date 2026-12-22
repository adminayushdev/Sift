import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, ListVideo, Lock, Plus } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Sheet } from '../components/Sheet.jsx';
import { SkeletonCard } from '../components/SkeletonCard.jsx';
import { SAMPLE_PLAYLISTS, SAMPLE_VIDEOS } from '../lib/sampleData.js';

function NewPlaylistSheet({ open, onClose }) {
  const [name, setName] = useState('');

  return (
    <Sheet open={open} onClose={onClose} title="New playlist">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setName('');
          onClose();
        }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="playlist-name" className="block text-sm font-medium">
            Name
          </label>
          <input
            id="playlist-name"
            name="name"
            type="text"
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-control border border-border bg-surface px-3 text-base text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-control border border-border font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-11 rounded-control bg-accent font-semibold text-white"
          >
            Create playlist
          </button>
        </div>
      </form>
    </Sheet>
  );
}

export function PlaylistsView({
  status = 'ready',
  error = '',
  playlists = [],
  videos = [],
  onRetry,
}) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <section>
      <PageHeader
        title="Playlists"
        action={
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="flex min-h-11 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-sm font-semibold text-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New playlist
          </button>
        }
      />

      {status === 'loading' && (
        <div role="status" className="mt-4 space-y-list">
          <p className="sr-only">Loading playlists...</p>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {status === 'error' && (
        <div className="mt-4">
          <ErrorBanner message={error || 'Could not load your playlists.'} onRetry={onRetry} />
        </div>
      )}

      {status === 'ready' && (
        <div className="mt-4">
          {playlists.length === 0 ? (
            <EmptyState
              icon={ListVideo}
              title="No playlists yet"
              message="Create a playlist to group your learning videos."
              action={
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  className="min-h-11 w-full rounded-control bg-accent px-4 text-sm font-semibold text-white"
                >
                  Create your first playlist
                </button>
              }
            />
          ) : (
            <ul className="space-y-list">
              {playlists.map((playlist) => {
                const count = videos.filter((video) =>
                  (video.playlistIds || []).includes(playlist.id),
                ).length;
                return (
                  <li key={playlist.id}>
                    <Link
                      to={`/playlists/${playlist.id}`}
                      className="flex min-h-14 items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 shadow-card"
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="truncate font-semibold">{playlist.name}</span>
                          {playlist.isDefault && (
                            <span className="flex shrink-0 items-center gap-1 rounded-chip bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              Locked
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-sm text-muted">
                          {count} {count === 1 ? 'video' : 'videos'}
                        </span>
                      </span>
                      <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <NewPlaylistSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </section>
  );
}

export default function Playlists() {
  return <PlaylistsView status="ready" playlists={SAMPLE_PLAYLISTS} videos={SAMPLE_VIDEOS} />;
}
