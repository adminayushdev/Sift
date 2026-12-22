export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-card border border-border bg-surface shadow-card"
    >
      <div className="aspect-video w-full animate-pulse bg-border/60" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-5/6 animate-pulse rounded bg-border/60" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-border/60" />
      </div>
    </div>
  );
}
