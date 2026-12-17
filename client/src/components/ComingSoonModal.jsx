import { useEffect, useRef } from 'react';
import { BookOpen, Smartphone } from 'lucide-react';

export function ComingSoonModal() {
  const dialogRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = dialogRef.current;
    dialog?.focus();

    const onKeyDown = (event) => {
      if (event.key !== 'Tab') return;
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        dialog.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="coming-soon-title"
        tabIndex={-1}
        className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-xl outline-none"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <BookOpen className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 id="coming-soon-title" className="mt-4 text-xl font-semibold text-slate-900">
          Sift is built for mobile. The desktop version is coming soon.
        </h2>
        <p className="mt-2 text-sm text-slate-600">Open Sift on your phone to start learning.</p>
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Smartphone className="h-4 w-4" aria-hidden="true" />
          Made for small screens
        </p>
      </div>
    </div>
  );
}
