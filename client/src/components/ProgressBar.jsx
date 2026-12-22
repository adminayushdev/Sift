export function ProgressBar({ value = 0, label }) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-label={label}
      className="h-1.5 w-full overflow-hidden rounded-chip bg-border"
    >
      <div className="h-full rounded-chip bg-accent" style={{ width: `${clamped}%` }} />
    </div>
  );
}
