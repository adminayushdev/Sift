import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ListX, Pencil, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { Sheet } from '../components/Sheet.jsx';
import { VideoCard } from '../components/VideoCard.jsx';
import { SAMPLE_PLAYLISTS, SAMPLE_VIDEOS } from '../lib/sampleData.js';

export default function PlaylistDetail() {
  const { id } = useParams();
  const playlist = SAMPLE_PLAYLISTS.find((item) => item.id === id);
  const [videos, setVideos] = useState(() =>
    playlist
      ? SAMPLE_VIDEOS.filter((video) => (video.playlistIds || []).includes(playlist.id))
      : [],
  );
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState(playlist?.name ?? '');

  if (!playlist) {
    return (
      <section>
        <Link
          to="/playlists"
          aria-label="Back to playlists"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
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

  const handleRemove = (videoId) => {
    setVideos((list) => list.filter((video) => video.id !== videoId));
  };

  return (
    <section>
      <div className="flex items-start gap-2">
        <Link
          to="/playlists"
          aria-label="Back to playlists"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1 pt-1">
          <h1 className="truncate text-xl font-semibold">{playlist.name}</h1>
          <p className="text-sm text-muted">
            {videos.length} {videos.length === 1 ? 'video' : 'videos'}
          </p>
        </div>
        <div className="flex items-center">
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

      <Sheet open={renameOpen} onClose={() => setRenameOpen(false)} title="Rename playlist">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setRenameOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="rename-playlist" className="block text-sm font-medium">
              Name
            </label>
            <input
              id="rename-playlist"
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
              onClick={() => setRenameOpen(false)}
              className="min-h-11 rounded-control border border-border font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-control bg-accent font-semibold text-white"
            >
              Save
            </button>
          </div>
        </form>
      </Sheet>

      <Sheet open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete playlist?">
        <p className="text-sm text-muted">
          Videos in this playlist move to Learning. The playlist itself will be removed.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDeleteOpen(false)}
            className="min-h-11 rounded-control border border-border font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(false)}
            className="min-h-11 rounded-control bg-danger font-semibold text-white"
          >
            Delete
          </button>
        </div>
      </Sheet>
    </section>
  );
}
