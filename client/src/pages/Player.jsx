import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Play, Plus, StickyNote, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { SkeletonCard } from '../components/SkeletonCard.jsx';
import { SAMPLE_NOTES, SAMPLE_VIDEOS } from '../lib/sampleData.js';

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function PlayerView({
  status = 'ready',
  error = '',
  video,
  notes = [],
  currentTime = 0,
  onToggleWatched,
  onAddNote,
  onDeleteNote,
}) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const watched = Boolean(video?.watched);
  const percent = video?.duration
    ? Math.min(100, Math.round((video.progress / video.duration) * 100))
    : 0;

  function handleSubmit(event) {
    event.preventDefault();
    const text = noteText.trim();
    if (!text) {
      return;
    }
    onAddNote?.({ time: currentTime, text });
    setNoteText('');
    setComposerOpen(false);
  }

  function closeComposer() {
    setNoteText('');
    setComposerOpen(false);
  }

  return (
    <section>
      <div className="flex items-center gap-2">
        <Link
          to="/"
          aria-label="Back to library"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
        {video && (
          <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{video.title}</h1>
        )}
      </div>

      {status === 'loading' && (
        <div role="status" className="mt-4">
          <p className="sr-only">Loading video...</p>
          <SkeletonCard />
        </div>
      )}

      {status === 'error' && (
        <div className="mt-4">
          <ErrorBanner message={error || 'This video was not found in your library.'} />
        </div>
      )}

      {status === 'ready' && video && (
        <>
          <div
            role="img"
            aria-label="Video player"
            className="mt-3 flex aspect-video w-full items-center justify-center rounded-card bg-text text-white"
          >
            <Play className="h-10 w-10" aria-hidden="true" fill="currentColor" />
          </div>

          <div className="mt-3">
            <ProgressBar value={percent} label="Watch progress" />
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-sm text-muted">{percent}% watched</span>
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
          </div>

          <section aria-labelledby="notes-heading" className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="notes-heading" className="text-lg font-semibold">
                Notes
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="flex min-h-11 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-sm font-semibold text-accent"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add note
              </button>
            </div>

            {composerOpen && (
              <form
                noValidate
                onSubmit={handleSubmit}
                className="mt-3 rounded-card border border-border bg-surface p-3 shadow-card"
              >
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="note-text" className="block text-sm font-medium">
                    Note
                  </label>
                  <span className="rounded-chip bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                    {formatTime(currentTime)}
                  </span>
                </div>
                <textarea
                  id="note-text"
                  name="text"
                  rows={3}
                  value={noteText}
                  onChange={(event) => setNoteText(event.target.value)}
                  className="mt-2 w-full rounded-control border border-border bg-surface p-3 text-base text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={closeComposer}
                    className="min-h-11 rounded-control border border-border font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-11 rounded-control bg-accent font-semibold text-white"
                  >
                    Save note
                  </button>
                </div>
              </form>
            )}

            <div className="mt-3">
              {notes.length === 0 ? (
                <EmptyState
                  icon={StickyNote}
                  title="No notes yet"
                  message="Add one at the current time."
                />
              ) : (
                <ul className="space-y-2">
                  {notes.map((note) => (
                    <li
                      key={note.id}
                      className="flex items-start gap-3 rounded-card border border-border bg-surface p-3 shadow-card"
                    >
                      <span className="shrink-0 rounded-chip bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                        {formatTime(note.time)}
                      </span>
                      <p className="min-w-0 flex-1 text-sm">{note.text}</p>
                      <button
                        type="button"
                        aria-label={`Delete note at ${formatTime(note.time)}`}
                        onClick={() => onDeleteNote?.(note.id)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </section>
  );
}

export default function Player() {
  const { videoId } = useParams();
  const video = SAMPLE_VIDEOS.find((item) => item.id === videoId) ?? null;
  const [watched, setWatched] = useState(Boolean(video?.watched));
  const [notes, setNotes] = useState(SAMPLE_NOTES);

  if (!video) {
    return <PlayerView status="error" error="This video was not found in your library." />;
  }

  const handleToggleWatched = () => {
    setWatched((value) => !value);
  };

  const handleAddNote = ({ time, text }) => {
    setNotes((list) => [...list, { id: `note-${list.length + 1}`, time, text }]);
  };

  const handleDeleteNote = (id) => {
    setNotes((list) => list.filter((note) => note.id !== id));
  };

  return (
    <PlayerView
      status="ready"
      video={{ ...video, watched }}
      notes={notes}
      currentTime={video.progress}
      onToggleWatched={handleToggleWatched}
      onAddNote={handleAddNote}
      onDeleteNote={handleDeleteNote}
    />
  );
}
