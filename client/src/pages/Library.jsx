import { useState } from 'react';
import { LibraryBig, Plus, Search, SearchX, X } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Sheet } from '../components/Sheet.jsx';
import { SkeletonCard } from '../components/SkeletonCard.jsx';
import { VideoCard } from '../components/VideoCard.jsx';
import { SAMPLE_PLAYLISTS, SAMPLE_VIDEOS } from '../lib/sampleData.js';

function AddVideoSheet({ open, onClose, playlists }) {
  const defaultPlaylistId =
    playlists.find((playlist) => playlist.isDefault)?.id ?? playlists[0]?.id ?? '';
  const [playlistId, setPlaylistId] = useState(defaultPlaylistId);

  return (
    <Sheet open={open} onClose={onClose} title="Add video">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onClose();
        }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="add-url" className="block text-sm font-medium">
            YouTube link
          </label>
          <input
            id="add-url"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://www.youtube.com/watch?v=..."
            className="mt-1.5 min-h-11 w-full rounded-control border border-border bg-surface px-3 text-base text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Playlist</legend>
          <div className="mt-2 space-y-1.5">
            {playlists.map((playlist) => (
              <label
                key={playlist.id}
                className="flex min-h-11 items-center gap-3 rounded-control border border-border px-3 text-sm"
              >
                <input
                  type="radio"
                  name="add-playlist"
                  value={playlist.id}
                  checked={playlistId === playlist.id}
                  onChange={() => setPlaylistId(playlist.id)}
                  className="h-4 w-4 accent-accent"
                />
                {playlist.name}
              </label>
            ))}
          </div>
        </fieldset>

        <button
          type="submit"
          className="min-h-11 w-full rounded-control bg-accent px-4 text-sm font-semibold text-white"
        >
          Save
        </button>
      </form>
    </Sheet>
  );
}

export function LibraryView({
  status = 'ready',
  error = '',
  videos = [],
  playlists = [],
  onRetry,
  onToggleWatched,
  onDelete,
}) {
  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? videos.filter((video) => video.title.toLowerCase().includes(needle))
    : videos;

  return (
    <section>
      <div className="sticky top-[calc(3.8125rem+env(safe-area-inset-top))] z-[5] -mx-page bg-bg/95 px-page pb-3 pt-1 backdrop-blur">
        <PageHeader
          title="Library"
          action={
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex min-h-11 items-center gap-1.5 rounded-control bg-accent px-3 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add video
            </button>
          }
        />

        <div className="relative mt-3">
          <label htmlFor="library-search" className="sr-only">
            Search videos
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id="library-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search videos"
            className="min-h-11 w-full rounded-control border border-border bg-surface pl-9 pr-11 text-base text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery('')}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {status === 'loading' && (
        <div role="status" className="mt-4 space-y-list">
          <p className="sr-only">Loading videos...</p>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {status === 'error' && (
        <div className="mt-4">
          <ErrorBanner message={error || 'Could not load your videos.'} onRetry={onRetry} />
        </div>
      )}

      {status === 'ready' && (
        <div className="mt-4">
          {videos.length === 0 ? (
            <EmptyState
              icon={LibraryBig}
              title="No videos yet"
              message="Paste a YouTube link to save your first learning video."
              action={
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="min-h-11 w-full rounded-control bg-accent px-4 text-sm font-semibold text-white"
                >
                  Add your first video
                </button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No videos match"
              message={`No videos match “${query.trim()}”.`}
              action={
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="min-h-11 w-full rounded-control border border-border px-4 text-sm font-semibold"
                >
                  Show all videos
                </button>
              }
            />
          ) : (
            <ul className="space-y-list">
              {filtered.map((video) => (
                <li key={video.id}>
                  <VideoCard
                    video={video}
                    playlists={playlists}
                    onToggleWatched={onToggleWatched}
                    onDelete={onDelete}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <AddVideoSheet open={addOpen} onClose={() => setAddOpen(false)} playlists={playlists} />
    </section>
  );
}

export default function Library() {
  const [videos, setVideos] = useState(SAMPLE_VIDEOS);

  const handleToggleWatched = (id) => {
    setVideos((list) =>
      list.map((video) => (video.id === id ? { ...video, watched: !video.watched } : video)),
    );
  };

  const handleDelete = (id) => {
    setVideos((list) => list.filter((video) => video.id !== id));
  };

  return (
    <LibraryView
      status="ready"
      videos={videos}
      playlists={SAMPLE_PLAYLISTS}
      onToggleWatched={handleToggleWatched}
      onDelete={handleDelete}
    />
  );
}
