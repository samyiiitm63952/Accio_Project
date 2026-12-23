"use client";

import { AlertCircle, CheckCircle2, RotateCw, WifiOff } from "lucide-react";

export function LoadingRows({ count = 4 }) {
  return (
    <div className="space-y-2.5" role="status" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs"
        >
          <div className="flex-1 space-y-2 animate-pulse">
            <div className="flex items-center gap-2">
              <div className="h-3 w-10 rounded bg-red-100" />
              <div className="h-3 w-32 rounded bg-zinc-200" />
            </div>
            <div className="h-3.5 w-5/6 rounded bg-zinc-100" />
          </div>
          <div className="h-8 w-8 shrink-0 rounded-lg bg-zinc-100 animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, subtitle }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-5 py-7 text-center">
      {Icon && (
        <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-700">
          <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </div>
      )}
      <p className="text-sm font-medium text-zinc-900">{title}</p>
      {subtitle && (
        <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-zinc-600">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-normal text-red-900"
    >
      <div className="flex items-center gap-2 min-w-0">
        <AlertCircle className="h-4 w-4 shrink-0 text-red-600" strokeWidth={2} aria-hidden="true" />
        <span className="leading-snug">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 active:bg-red-800"
        >
          <RotateCw className="h-3 w-3" strokeWidth={2.25} aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}

export function StatusNotice({ tone = "success", message }) {
  if (!message) return null;
  const styles =
    tone === "success"
      ? {
          box: "border-emerald-200 bg-emerald-50 text-emerald-900",
          Icon: CheckCircle2,
          iconCls: "text-emerald-700",
          role: "status",
        }
      : tone === "warning"
      ? {
          box: "border-amber-300 bg-amber-50 text-amber-950",
          Icon: WifiOff,
          iconCls: "text-amber-700",
          role: "status",
        }
      : {
          box: "border-red-200 bg-red-50 text-red-900",
          Icon: AlertCircle,
          iconCls: "text-red-600",
          role: "alert",
        };

  const { Icon } = styles;

  return (
    <div
      role={styles.role}
      className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-normal ${styles.box}`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${styles.iconCls}`} strokeWidth={2} aria-hidden="true" />
      <span className="leading-snug">{message}</span>
    </div>
  );
}
