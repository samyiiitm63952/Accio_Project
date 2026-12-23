"use client";

export function LoadingRows({ count = 4 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-16 rounded-xl bg-zinc-900/80 border border-zinc-800 animate-pulse"
        />
      ))}
    </div>
  );
}

export function EmptyState({ title, subtitle }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-center">
      <p className="text-sm font-medium text-zinc-200">{title}</p>
      {subtitle && <p className="mt-1 text-xs text-zinc-400">{subtitle}</p>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg bg-red-500/20 px-2.5 py-1 font-medium text-red-100 hover:bg-red-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400"
        >
          Retry
        </button>
      )}
    </div>
  );
}
