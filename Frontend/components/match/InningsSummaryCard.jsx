"use client";

import { Sparkles, X } from "lucide-react";

export default function InningsSummaryCard({ summary, onDismiss }) {
  if (!summary || !Array.isArray(summary.highlights) || summary.highlights.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="innings-summary-heading"
      className="rounded-2xl border border-rose-200/90 bg-white p-4 shadow-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-50 text-red-600"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2
              id="innings-summary-heading"
              className="truncate text-sm font-semibold tracking-tight text-zinc-900"
            >
              {summary.title || `Innings ${summary.innings} Summary`}
            </h2>
            {summary.score && (
              <p className="text-xs font-normal text-red-700 tabular-nums">
                Final: {summary.score}
              </p>
            )}
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss innings summary"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-rose-50 hover:text-red-700"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      <ul className="mt-3 space-y-2 border-t border-zinc-100 pt-3">
        {summary.highlights.slice(0, 3).map((item, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-700">
            <span
              aria-hidden="true"
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-600"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
