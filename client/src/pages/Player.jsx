import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { ArrowLeft, Play, Plus, StickyNote, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { SkeletonCard } from '../components/SkeletonCard.jsx';
import { apiFetch } from '../lib/api.js';
import { loadYouTubeApi } from '../lib/youtubePlayer.js';

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function PlayerView({
  status = 'ready',
  error = '',
  actionError = '',
  video,
  notes = [],
  notesStatus = 'ready',
  notesError = '',
  currentTime = 0,
  duration = 0,
  player = null,
  playerError = '',
  backTo = '/',
  backLabel = 'Back to library',
  onRetry,
  onRetryNotes,
  onToggleWatched,
  onAddNote,
  onDeleteNote,
  onSeekNote,
}) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerTime, setComposerTime] = useState(0);
  const [noteText, setNoteText] = useState('');
  const [composerError, setComposerError] = useState('');
  const [saving, setSaving] = useState(false);
  const watched = Boolean(video?.watched);
  const total = duration || video?.duration || 0;
  const percent = total > 0 ? Math.min(100, Math.round((currentTime / total) * 100)) : 0;

  function openComposer() {
    setComposerTime(Math.max(0, Math.floor(currentTime || 0)));
    setComposerError('');
    setComposerOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const text = noteText.trim();
    if (!text) {
      setComposerError('Write a note');
      return;
    }
    setSaving(true);
    setComposerError('');
    try {
      await onAddNote?.({ time: composerTime, text });
      setNoteText('');
      setComposerOpen(false);
    } catch (err) {
      setComposerError(err?.message || 'Could not save this note.');
    } finally {
      setSaving(false);
    }
  }

  function closeComposer() {
    setNoteText('');
    setComposerError('');
    setComposerOpen(false);
  }

  return (
    <section>
      <div className="flex items-center gap-2">
        <Link
          to={backTo}
          aria-label={backLabel}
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
          <ErrorBanner message={error || 'This video was not found in your library.'} onRetry={onRetry} />
        </div>
      )}

      {status === 'ready' && video && (
        <>
          {playerError ? (
            <p
              role="alert"
              className="mt-3 rounded-control border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
            >
              {playerError}
            </p>
          ) : player ? (
            <div className="mt-3 aspect-video w-full overflow-hidden rounded-card bg-text">
              {player}
            </div>
          ) : (
            <div
              role="img"
              aria-label="Video player"
              className="mt-3 flex aspect-video w-full items-center justify-center rounded-card bg-text text-white"
            >
              <Play className="h-10 w-10" aria-hidden="true" fill="currentColor" />
            </div>
          )}

          {actionError && (
            <div className="mt-3">
              <ErrorBanner message={actionError} />
            </div>
          )}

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
                onClick={openComposer}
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
                    {formatTime(composerTime)}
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
                {composerError && (
                  <p role="alert" className="mt-2 text-sm text-danger">
                    {composerError}
                  </p>
                )}
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={closeComposer}
                    disabled={saving}
                    className="min-h-11 rounded-control border border-border font-semibold disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-11 rounded-control bg-accent font-semibold text-white disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save note'}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-3">
              {notesStatus === 'loading' && (
                <div role="status">
                  <p className="sr-only">Loading notes...</p>
                  <SkeletonCard />
                </div>
              )}
              {notesStatus === 'error' && (
                <ErrorBanner
                  message={notesError || 'Could not load notes.'}
                  onRetry={onRetryNotes}
                />
              )}
              {notesStatus === 'ready' && notes.length === 0 && (
                <EmptyState
                  icon={StickyNote}
                  title="No notes yet"
                  message="Add one at the current time."
                />
              )}
              {notesStatus === 'ready' && notes.length > 0 && (
                <ul className="space-y-2">
                  {notes.map((note) => (
                    <li
                      key={note.id}
                      className="flex items-start gap-3 rounded-card border border-border bg-surface p-3 shadow-card"
                    >
                      <button
                        type="button"
                        aria-label={`Seek to ${formatTime(note.time)}`}
                        onClick={() => onSeekNote?.(note)}
                        className="min-h-11 shrink-0 rounded-chip bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent"
                      >
                        {formatTime(note.time)}
                      </button>
                      <p className="min-w-0 flex-1 self-center text-sm">{note.text}</p>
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
  const location = useLocation();
  const [status, setStatus] = useState('loading');
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [playerError, setPlayerError] = useState('');
  const [video, setVideo] = useState(null);
  const [notes, setNotes] = useState([]);
  const [notesStatus, setNotesStatus] = useState('loading');
  const [notesError, setNotesError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const videoRef = useRef(null);
  videoRef.current = video;
  const playerRef = useRef(null);
  const currentTimeRef = useRef(0);
  const durationRef = useRef(0);
  const hostRef = useRef(null);

  const loadNotes = useCallback(async () => {
    setNotesStatus('loading');
    setNotesError('');
    try {
      const data = await apiFetch(`/videos/${videoId}/notes`);
      setNotes(data.notes || []);
      setNotesStatus('ready');
    } catch (err) {
      setNotesError(err.message || 'Could not load notes.');
      setNotesStatus('error');
    }
  }, [videoId]);

  const loadVideo = useCallback(async () => {
    setStatus('loading');
    setError('');
    setActionError('');
    setPlayerError('');
    setNotFound(false);
    setNotes([]);
    setNotesStatus('loading');
    setNotesError('');
    try {
      const data = await apiFetch(`/videos/${videoId}`);
      const loaded = data.video;
      setVideo(loaded);
      currentTimeRef.current = loaded.progress || 0;
      durationRef.current = loaded.duration || 0;
      setCurrentTime(loaded.progress || 0);
      setDuration(loaded.duration || 0);
      setStatus('ready');
      loadNotes();
    } catch (err) {
      if (err.status === 404) {
        setNotFound(true);
        setError('This video was not found in your library.');
      } else {
        setError(err.message || 'Could not load this video.');
      }
      setStatus('error');
    }
  }, [videoId, loadNotes]);

  useEffect(() => {
    loadVideo();
  }, [loadVideo]);

  const readTime = useCallback(() => {
    const player = playerRef.current;
    try {
      const time = player?.getCurrentTime?.();
      if (typeof time === 'number' && Number.isFinite(time)) {
        return Math.max(0, time);
      }
    } catch {
      // fall back to the last known time
    }
    return currentTimeRef.current;
  }, []);

  const readDuration = useCallback(() => {
    const player = playerRef.current;
    try {
      const value = player?.getDuration?.();
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        return value;
      }
    } catch {
      // fall back to the stored duration
    }
    return durationRef.current || videoRef.current?.duration || 0;
  }, []);

  const saveProgress = useCallback(
    async ({ keepalive = false } = {}) => {
      const current = videoRef.current;
      if (!current?.id) {
        return null;
      }
      const time = Math.floor(readTime());
      const length = Math.floor(readDuration());
      const payload = { progress: time };
      if (length > 0) {
        payload.duration = length;
      }
      try {
        const data = await apiFetch(`/videos/${current.id}/progress`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
          keepalive,
        });
        if (data?.video) {
          setVideo(data.video);
        }
        return data;
      } catch (err) {
        setActionError(err.message || 'Could not save your progress.');
        return null;
      }
    },
    [readTime, readDuration],
  );

  useEffect(() => {
    if (status !== 'ready' || !video?.id) {
      return undefined;
    }
    const syncTime = () => {
      const time = readTime();
      currentTimeRef.current = time;
      setCurrentTime(time);
    };
    const handleVisibility = () => {
      if (document.hidden) {
        syncTime();
        try {
          playerRef.current?.pauseVideo?.();
        } catch {
          // ignore player errors while hiding
        }
        saveProgress();
      }
    };
    const handlePageHide = () => {
      saveProgress({ keepalive: true });
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      saveProgress({ keepalive: true });
    };
  }, [status, video?.id, readTime, saveProgress]);

  useEffect(() => {
    if (status !== 'ready' || !video?.youtubeId) {
      return undefined;
    }
    const host = hostRef.current;
    if (!host) {
      return undefined;
    }
    let cancelled = false;
    let player = null;
    let progressTimer = null;
    let saveTimer = null;

    const clearTimers = () => {
      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }
      if (saveTimer) {
        clearInterval(saveTimer);
        saveTimer = null;
      }
    };

    const syncTime = () => {
      const time = readTime();
      currentTimeRef.current = time;
      setCurrentTime(time);
    };

    const handleStateChange = (event) => {
      const state = event?.data;
      if (state === 1) {
        syncTime();
        clearTimers();
        progressTimer = setInterval(syncTime, 1000);
        saveTimer = setInterval(() => {
          saveProgress();
        }, 5000);
      } else if (state === 2 || state === 0) {
        clearTimers();
        syncTime();
        saveProgress();
      }
    };

    const start = Math.max(0, Math.floor(currentTimeRef.current || 0));
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) {
          return;
        }
        player = new YT.Player(host, {
          videoId: video.youtubeId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            ...(start > 0 ? { start } : {}),
          },
          events: {
            onReady: (event) => {
              playerRef.current = event?.target ?? player;
              const length = readDuration();
              if (length > 0) {
                durationRef.current = length;
                setDuration(length);
              }
            },
            onStateChange: handleStateChange,
          },
        });
        playerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) {
          setPlayerError('Could not load the YouTube player. Check your connection and try again.');
        }
      });

    return () => {
      cancelled = true;
      clearTimers();
      if (playerRef.current === player) {
        playerRef.current = null;
      }
      try {
        player?.destroy?.();
      } catch {
        // ignore destroy errors
      }
    };
  }, [status, video?.youtubeId, readTime, readDuration, saveProgress]);

  const handleToggleWatched = async () => {
    const current = videoRef.current;
    if (!current?.id) {
      return;
    }
    setActionError('');
    try {
      const data = await apiFetch(`/videos/${current.id}/watch`, { method: 'PATCH' });
      if (data?.video) {
        setVideo(data.video);
      }
    } catch (err) {
      setActionError(err.message || 'Could not update this video.');
    }
  };

  const handleAddNote = async ({ time, text }) => {
    const current = videoRef.current;
    if (!current?.id) {
      return;
    }
    const data = await apiFetch(`/videos/${current.id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ time: Math.floor(time), text }),
    });
    if (data?.note) {
      setNotes((list) =>
        [...list, data.note].sort((a, b) => a.time - b.time),
      );
    }
  };

  const handleDeleteNote = async (id) => {
    setActionError('');
    try {
      await apiFetch(`/notes/${id}`, { method: 'DELETE' });
      setNotes((list) => list.filter((note) => note.id !== id));
    } catch (err) {
      setActionError(err.message || 'Could not delete this note.');
    }
  };

  const handleSeekNote = (note) => {
    const time = Math.max(0, Math.floor(note?.time || 0));
    try {
      playerRef.current?.seekTo?.(time, true);
    } catch {
      // ignore player errors while seeking
    }
    currentTimeRef.current = time;
    setCurrentTime(time);
  };

  const from = location.state?.from;
  const backTo = typeof from === 'string' && from.startsWith('/playlists/') ? from : '/';
  const backLabel = backTo === '/' ? 'Back to library' : 'Back to playlist';

  return (
    <PlayerView
      status={status}
      error={error}
      actionError={actionError}
      video={video}
      notes={notes}
      notesStatus={notesStatus}
      notesError={notesError}
      currentTime={currentTime}
      duration={duration}
      playerError={playerError}
      backTo={backTo}
      backLabel={backLabel}
      onRetry={notFound ? undefined : loadVideo}
      onRetryNotes={loadNotes}
      player={
        <div ref={hostRef} className="h-full w-full" />
      }
      onToggleWatched={handleToggleWatched}
      onAddNote={handleAddNote}
      onDeleteNote={handleDeleteNote}
      onSeekNote={handleSeekNote}
    />
  );
}
