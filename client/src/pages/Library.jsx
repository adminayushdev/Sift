import { useCallback, useEffect, useState } from 'react';
import { LibraryBig, Plus, Search, SearchX, X } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Sheet } from '../components/Sheet.jsx';
import { SkeletonCard } from '../components/SkeletonCard.jsx';
import { VideoCard } from '../components/VideoCard.jsx';
import { apiFetch } from '../lib/api.js';

function AddVideoSheet({ open, onClose, playlists, onAdded }) {
  const defaultPlaylistId =
    playlists.find((playlist) => playlist.isDefault)?.id ?? playlists[0]?.id ?? '';
  const [playlistId, setPlaylistId] = useState(defaultPlaylistId);
  const [url, setUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (open) {
      setPlaylistId(defaultPlaylistId);
      setSubmitError('');
    }
  }, [open, defaultPlaylistId]);

  function close() {
    setSubmitError('');
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const body = { url: url.trim() };
      if (playlistId) {
        body.playlistId = playlistId;
      }
      const data = await apiFetch('/videos', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setUrl('');
      onAdded?.(data.video);
      onClose();
    } catch (err) {
      setSubmitError(err.message || 'Could not add this video.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet open={open} onClose={close} title="Add video">
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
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
            value={url}
            onChange={(event) => setUrl(event.target.value)}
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

        {submitError && (
          <p
            role="alert"
            className="rounded-control border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
          >
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-11 w-full rounded-control bg-accent px-4 text-sm font-semibold text-white transition-colors disabled:opacity-60"
        >
          {submitting ? 'Adding...' : 'Save'}
        </button>
      </form>
    </Sheet>
  );
}

function AddToPlaylistSheet({ open, video, playlists, onClose, onAdd }) {
  const [submittingId, setSubmittingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
    }
  }, [open, video?.id]);

  const candidates = playlists.filter(
    (playlist) => !(video?.playlistIds || []).includes(playlist.id),
  );

  function close() {
    if (submittingId) return;
    setError('');
    onClose();
  }

  async function handleAdd(playlistId) {
    setError('');
    setSubmittingId(playlistId);
    try {
      await onAdd?.(playlistId);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not add this video to the playlist.');
    } finally {
      setSubmittingId('');
    }
  }

  return (
    <Sheet open={open} onClose={close} title="Add to playlist">
      {candidates.length === 0 ? (
        <p className="text-sm text-muted">This video is already in all your playlists.</p>
      ) : (
        <div className="space-y-2">
          {candidates.map((playlist) => (
            <button
              key={playlist.id}
              type="button"
              onClick={() => handleAdd(playlist.id)}
              disabled={submittingId === playlist.id}
              className="min-h-11 w-full rounded-control border border-border px-3 text-left text-sm font-medium disabled:opacity-60"
            >
              {submittingId === playlist.id ? 'Adding...' : playlist.name}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-control border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}
    </Sheet>
  );
}

export function LibraryView({
  status = 'ready',
  error = '',
  actionError = '',
  videos = [],
  playlists = [],
  onRetry,
  onToggleWatched,
  onDelete,
  onAdded,
  onAddVideoToPlaylist,
}) {
  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [playlistTarget, setPlaylistTarget] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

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

      {actionError && (
        <div className="mt-4">
          <ErrorBanner message={actionError} />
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
                    onAddToPlaylist={
                      onAddVideoToPlaylist ? (item) => setPlaylistTarget(item) : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <AddVideoSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        playlists={playlists}
        onAdded={onAdded}
      />

      <AddToPlaylistSheet
        open={Boolean(playlistTarget)}
        video={playlistTarget}
        playlists={playlists}
        onClose={() => setPlaylistTarget(null)}
        onAdd={async (playlistId) => {
          await onAddVideoToPlaylist?.(playlistTarget?.id, playlistId);
          const playlist = playlists.find((item) => item.id === playlistId);
          setToast(`Added to ${playlist?.name ?? 'playlist'}`);
        }}
      />

      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 bottom-24 z-30 mx-auto w-fit max-w-[calc(100%-2rem)] rounded-chip bg-text px-4 py-2 text-sm font-medium text-white shadow-card"
        >
          {toast}
        </div>
      )}
    </section>
  );
}

export default function Library() {
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [videos, setVideos] = useState([]);
  const [playlists, setPlaylists] = useState([]);

  const loadVideos = useCallback(async () => {
    setStatus('loading');
    setError('');
    setActionError('');
    try {
      const [videoData, playlistData] = await Promise.all([
        apiFetch('/videos'),
        apiFetch('/playlists'),
      ]);
      setVideos(videoData.videos || []);
      setPlaylists(playlistData.playlists || []);
      setStatus('ready');
    } catch (err) {
      setError(err.message || 'Could not load your videos.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  const handleToggleWatched = async (id) => {
    setActionError('');
    try {
      const data = await apiFetch(`/videos/${id}/watch`, { method: 'PATCH' });
      setVideos((list) =>
        list.map((video) => (video.id === id ? data.video : video)),
      );
    } catch (err) {
      setActionError(err.message || 'Could not update this video.');
    }
  };

  const handleDelete = async (id) => {
    setActionError('');
    try {
      await apiFetch(`/videos/${id}`, { method: 'DELETE' });
      setVideos((list) => list.filter((video) => video.id !== id));
    } catch (err) {
      setActionError(err.message || 'Could not delete this video.');
    }
  };

  const handleAdded = (video) => {
    setVideos((list) => [video, ...list.filter((item) => item.id !== video.id)]);
    setActionError('');
    setStatus('ready');
  };

  const handleAddToPlaylist = async (videoId, playlistId) => {
    await apiFetch(`/playlists/${playlistId}/videos`, {
      method: 'POST',
      body: JSON.stringify({ videoId }),
    });
    setVideos((list) =>
      list.map((video) =>
        video.id === videoId
          ? {
              ...video,
              playlistIds: [...new Set([...(video.playlistIds || []), playlistId])],
            }
          : video,
      ),
    );
  };

  return (
    <LibraryView
      status={status}
      error={error}
      actionError={actionError}
      videos={videos}
      playlists={playlists}
      onRetry={loadVideos}
      onToggleWatched={handleToggleWatched}
      onDelete={handleDelete}
      onAdded={handleAdded}
      onAddVideoToPlaylist={handleAddToPlaylist}
    />
  );
}
