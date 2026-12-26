import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Check, MoreVertical } from 'lucide-react';
import { Sheet } from './Sheet.jsx';

export function VideoCard({
  video,
  playlists = [],
  onToggleWatched,
  onDelete,
  onRemove,
  onAddToPlaylist,
  removeTitle = 'Remove from playlist?',
  removeMessage = 'The video stays in your library.',
  removeConfirmLabel = 'Remove',
}) {
  const [actionsOpen, setActionsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const location = useLocation();
  const hasMenu = Boolean(onDelete || onRemove || onAddToPlaylist);
  const watchPath = `/watch/${video.id}`;
  const watchState = { from: location.pathname };

  const playlistNames = playlists
    .filter((playlist) => (video.playlistIds || []).includes(playlist.id))
    .map((playlist) => playlist.name);
  const watched = Boolean(video.watched);

  return (
    <article className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div className="relative aspect-video w-full overflow-hidden bg-border/40">
        <Link
          to={watchPath}
          state={watchState}
          aria-label={`Watch ${video.title}`}
          className="block h-full w-full"
        >
          <img
            src={video.thumbnail}
            alt=""
            loading="lazy"
            className={`h-full w-full object-cover ${watched ? 'opacity-50' : ''}`}
          />
        </Link>
        {watched && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-chip bg-success px-2 py-0.5 text-xs font-semibold text-white">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Watched
          </span>
        )}
      </div>

      <div className="p-3">
        <h2
          className={`text-base font-semibold leading-snug ${
            watched ? 'text-muted' : 'text-text'
          }`}
        >
          <Link to={watchPath} state={watchState} className="flex min-h-11 items-center">
            <span className="line-clamp-2">{video.title}</span>
          </Link>
        </h2>

        {playlistNames.length > 0 && (
          <ul aria-label="Playlists" className="mt-2 flex flex-wrap gap-1.5">
            {playlistNames.map((name) => (
              <li
                key={name}
                className="rounded-chip bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent"
              >
                {name}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            aria-pressed={watched}
            onClick={() => onToggleWatched?.(video.id)}
            className={`min-h-11 rounded-control border px-3 text-sm font-semibold transition-colors ${
              watched
                ? 'border-success/30 bg-success/10 text-success'
                : 'border-border text-muted'
            }`}
          >
            {watched ? 'Mark unwatched' : 'Mark watched'}
          </button>
          {hasMenu && (
            <button
              type="button"
              aria-label={`More actions for ${video.title}`}
              aria-haspopup="dialog"
              aria-expanded={actionsOpen}
              onClick={() => setActionsOpen((open) => !open)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted"
            >
              <MoreVertical className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

      </div>

      <Sheet open={actionsOpen} onClose={() => setActionsOpen(false)} title="Video actions">
        <div className="flex flex-col gap-2">
          {onAddToPlaylist && (
            <button
              type="button"
              onClick={() => {
                setActionsOpen(false);
                onAddToPlaylist(video);
              }}
              className="min-h-11 w-full rounded-control border border-border px-3 text-left text-sm font-medium"
            >
              Add to playlist
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={() => {
                setActionsOpen(false);
                setRemoveOpen(true);
              }}
              className="min-h-11 w-full rounded-control border border-border px-3 text-left text-sm font-medium text-danger"
            >
              Remove from playlist
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => {
                setActionsOpen(false);
                setConfirmOpen(true);
              }}
              className="min-h-11 w-full rounded-control bg-danger px-3 text-left text-sm font-semibold text-white"
            >
              Delete
            </button>
          )}
        </div>
      </Sheet>

      <Sheet open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Delete video?">
        <p className="text-sm text-muted">
          “{video.title}” and its notes will be deleted. This cannot be undone.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setConfirmOpen(false)}
            className="min-h-11 rounded-control border border-border font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmOpen(false);
              onDelete?.(video.id);
            }}
            className="min-h-11 rounded-control bg-danger font-semibold text-white"
          >
            Delete video
          </button>
        </div>
      </Sheet>

      <Sheet open={removeOpen} onClose={() => setRemoveOpen(false)} title={removeTitle}>
        <p className="text-sm text-muted">{removeMessage}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRemoveOpen(false)}
            className="min-h-11 rounded-control border border-border font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setRemoveOpen(false);
              onRemove?.(video.id);
            }}
            className="min-h-11 rounded-control bg-danger font-semibold text-white"
          >
            {removeConfirmLabel}
          </button>
        </div>
      </Sheet>
    </article>
  );
}
