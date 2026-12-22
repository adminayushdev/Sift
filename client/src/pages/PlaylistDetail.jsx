import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ListX, Pencil, Plus, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { Sheet } from '../components/Sheet.jsx';
import { SkeletonCard } from '../components/SkeletonCard.jsx';
import { VideoCard } from '../components/VideoCard.jsx';
import { apiFetch } from '../lib/api.js';

function BackLink() {
  return (
    <Link
      to="/playlists"
      aria-label="Back to playlists"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text"
    >
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}

function RenameSheet({ open, onClose, initialName, onRename }) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function close() {
    if (submitting) {
      return;
    }
    setError('');
    setName(initialName);
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Playlist name is required');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onRename(trimmed);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not rename this playlist.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet open={open} onClose={close} title="Rename playlist">
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="rename-playlist" className="block text-sm font-medium">
            Name
          </label>
          <input
            id="rename-playlist"
            name="name"
            type="text"
            autoComplete="off"
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'rename-playlist-error' : undefined}
            className="mt-1.5 min-h-11 w-full rounded-control border border-border bg-surface px-3 text-base text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          {error && (
            <p id="rename-playlist-error" role="alert" className="mt-1.5 text-sm text-danger">
              {error}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={close}
            disabled={submitting}
            className="min-h-11 rounded-control border border-border font-semibold disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-11 rounded-control bg-accent font-semibold text-white transition-colors disabled:opacity-60"
          >
            {submitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </Sheet>
  );
}

function DeleteSheet({ open, onClose, onDelete }) {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function close() {
    if (submitting) {
      return;
    }
    setError('');
    onClose();
  }

  async function handleDelete() {
    setError('');
    setSubmitting(true);
    try {
      await onDelete();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not delete this playlist.');
      setSubmitting(false);
    }
  }

  return (
    <Sheet open={open} onClose={close} title="Delete playlist?">
      <p className="text-sm text-muted">
        Videos in this playlist move to Learning. The playlist itself will be removed.
      </p>
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-control border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={close}
          disabled={submitting}
          className="min-h-11 rounded-control border border-border font-semibold disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={submitting}
          className="min-h-11 rounded-control bg-danger font-semibold text-white transition-colors disabled:opacity-60"
        >
          {submitting ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </Sheet>
  );
}

function AddVideosSheet({ open, onClose, videos, onAdd }) {
  const existingRef = useRef(videos);
  existingRef.current = videos;
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [addingId, setAddingId] = useState('');
  const [addError, setAddError] = useState('');

  const loadCandidates = useCallback(async () => {
    setStatus('loading');
    setError('');
    setAddError('');
    try {
      const data = await apiFetch('/videos');
      const inPlaylist = new Set(existingRef.current.map((video) => video.id));
      setCandidates((data.videos || []).filter((video) => !inPlaylist.has(video.id)));
      setStatus('ready');
    } catch (err) {
      setError(err.message || 'Could not load your videos.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadCandidates();
    }
  }, [open, loadCandidates]);

  async function handleAdd(video) {
    setAddError('');
    setAddingId(video.id);
    try {
      await onAdd(video);
      setCandidates((list) => list.filter((item) => item.id !== video.id));
    } catch (err) {
      setAddError(err.message || 'Could not add this video.');
    } finally {
      setAddingId('');
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add videos">
      {status === 'loading' && (
        <div role="status">
          <p className="text-sm text-muted">Loading videos...</p>
        </div>
      )}

      {status === 'error' && <ErrorBanner message={error} onRetry={loadCandidates} />}

      {status === 'ready' && (
        <>
          {candidates.length === 0 ? (
            <p className="text-sm text-muted">All your videos are in this playlist.</p>
          ) : (
            <ul className="space-y-2">
              {candidates.map((video) => (
                <li
                  key={video.id}
                  className="flex items-center justify-between gap-3 rounded-control border border-border p-2 pl-3"
                >
                  <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium">
                    {video.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAdd(video)}
                    disabled={addingId === video.id}
                    className="min-h-11 shrink-0 rounded-control bg-accent px-3 text-sm font-semibold text-white transition-colors disabled:opacity-60"
                  >
                    {addingId === video.id ? 'Adding...' : 'Add'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {addError && (
        <p
          role="alert"
          className="mt-3 rounded-control border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
        >
          {addError}
        </p>
      )}
    </Sheet>
  );
}

export default function PlaylistDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [playlist, setPlaylist] = useState(null);
  const [videos, setVideos] = useState([]);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const loadPlaylist = useCallback(async () => {
    setStatus('loading');
    setError('');
    setActionError('');
    try {
      const data = await apiFetch(`/playlists/${id}`);
      setPlaylist(data.playlist);
      setVideos(data.videos || []);
      setStatus('ready');
    } catch (err) {
      if (err.status === 404) {
        setStatus('notfound');
      } else {
        setError(err.message || 'Could not load this playlist.');
        setStatus('error');
      }
    }
  }, [id]);

  useEffect(() => {
    loadPlaylist();
  }, [loadPlaylist]);

  if (status === 'loading') {
    return (
      <section>
        <BackLink />
        <div role="status" className="mt-4 space-y-list">
          <p className="sr-only">Loading playlist...</p>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </section>
    );
  }

  if (status === 'notfound') {
    return (
      <section>
        <BackLink />
        <div className="mt-6">
          <EmptyState
            icon={ListX}
            title="Playlist not found"
            message="This playlist does not exist or was removed."
          />
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section>
        <BackLink />
        <div className="mt-4">
          <ErrorBanner message={error} onRetry={loadPlaylist} />
        </div>
      </section>
    );
  }

  const handleRemove = async (videoId) => {
    setActionError('');
    try {
      await apiFetch(`/playlists/${id}/videos/${videoId}`, { method: 'DELETE' });
      setVideos((list) => list.filter((video) => video.id !== videoId));
    } catch (err) {
      setActionError(err.message || 'Could not remove this video.');
    }
  };

  const handleRename = async (name) => {
    const data = await apiFetch(`/playlists/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
    setPlaylist((current) => ({ ...current, ...data.playlist }));
  };

  const handleDelete = async () => {
    await apiFetch(`/playlists/${id}`, { method: 'DELETE' });
    navigate('/playlists');
  };

  const handleAddVideo = async (video) => {
    const data = await apiFetch(`/playlists/${id}/videos`, {
      method: 'POST',
      body: JSON.stringify({ videoId: video.id }),
    });
    setVideos((list) => [
      ...list,
      {
        ...video,
        playlistIds: [...new Set([...(video.playlistIds || []), id])],
      },
    ]);
    if (data.playlist) {
      setPlaylist((current) => ({ ...current, videoCount: data.playlist.videoCount }));
    }
  };

  return (
    <section>
      <div className="flex items-start gap-2">
        <BackLink />
        <div className="min-w-0 flex-1 pt-1">
          <h1 className="truncate text-xl font-semibold">{playlist.name}</h1>
          <p className="text-sm text-muted">
            {videos.length} {videos.length === 1 ? 'video' : 'videos'}
          </p>
        </div>
        <div className="flex items-center">
          <button
            type="button"
            aria-label="Add videos"
            onClick={() => setAddOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-accent"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Rename playlist"
            onClick={() => setRenameOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted"
          >
            <Pencil className="h-5 w-5" aria-hidden="true" />
          </button>
          {!playlist.isDefault && (
            <button
              type="button"
              aria-label="Delete playlist"
              onClick={() => setDeleteOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-danger"
            >
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {playlist.isDefault && (
        <p className="mt-3 rounded-control bg-accent-soft px-3 py-2 text-sm text-accent">
          Videos removed from {playlist.name} are deleted from your library.
        </p>
      )}

      {actionError && (
        <div className="mt-4">
          <ErrorBanner message={actionError} />
        </div>
      )}

      <div className="mt-4">
        {videos.length === 0 ? (
          <EmptyState
            icon={ListX}
            title="No videos yet"
            message="Videos you add to this playlist will appear here."
          />
        ) : (
          <ul className="space-y-list">
            {videos.map((video) => (
              <li key={video.id}>
                <VideoCard
                  video={video}
                  onRemove={handleRemove}
                  removeTitle={
                    playlist.isDefault ? `Remove from ${playlist.name}?` : 'Remove from playlist?'
                  }
                  removeMessage={
                    playlist.isDefault
                      ? 'This video will be deleted from your library, including its notes.'
                      : 'The video stays in your library.'
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <RenameSheet
        key={playlist.name}
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        initialName={playlist.name}
        onRename={handleRename}
      />

      <DeleteSheet
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onDelete={handleDelete}
      />

      <AddVideosSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        videos={videos}
        onAdd={handleAddVideo}
      />
    </section>
  );
}
