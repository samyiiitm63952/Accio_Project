"use client";

import { useState } from "react";
import { Radio } from "lucide-react";
import BallBadge, { formatBallSummary } from "@/components/match/BallBadge";
import { LoadingRows, EmptyState } from "@/components/ui/StateNotice";

const PAGE_SIZE = 30;

export default function BallFeed({ balls = [], loading }) {
  const [limit, setLimit] = useState(PAGE_SIZE);

  if (loading && balls.length === 0) {
    return <LoadingRows count={5} />;
  }

  if (balls.length === 0) {
    return (
      <EmptyState
        icon={Radio}
        title="No deliveries yet"
        subtitle="Live balls and AI commentary will stream here automatically every few seconds."
      />
    );
  }

  const visibleBalls = balls.slice(0, limit);
  const remaining = balls.length - visibleBalls.length;

  return (
    <section
      aria-labelledby="ball-feed-heading"
      className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-zinc-100 px-4 pt-3">
        <h2
          id="ball-feed-heading"
          className="border-b-2 border-red-600 pb-2.5 text-sm font-semibold tracking-tight text-red-700"
        >
          Ball by Ball
        </h2>
        <span className="pb-2 text-xs font-normal text-zinc-600 tabular-nums">
          {balls.length} {balls.length === 1 ? "delivery" : "deliveries"}
        </span>
      </div>

      <div className="divide-y divide-zinc-100">
        {visibleBalls.map((ball, idx) => {
          const isHighlight = idx === 0 || ball.isWicket || ball.runsOffBat === 4 || ball.runsOffBat === 6;
          return (
            <article
              key={ball.seq}
              className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                idx === 0
                  ? "bg-rose-50/75"
                  : isHighlight
                  ? "bg-rose-50/25 hover:bg-rose-50/45"
                  : "bg-white hover:bg-zinc-50/70"
              }`}
            >
              <span className="w-9 shrink-0 pt-1.5 text-xs font-semibold text-zinc-700 tabular-nums">
                {ball.over}.{ball.ballInOver}
              </span>

              <BallBadge ball={ball} variant="feed" />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-zinc-900">
                    {ball.bowler} to {ball.batsman}
                  </p>
                  <span className="shrink-0 text-[11px] font-normal text-zinc-500 tabular-nums">
                    #{ball.seq}
                  </span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-700">
                  {ball.commentary ? ball.commentary : formatBallSummary(ball)}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {remaining > 0 && (
        <div className="border-t border-zinc-100 p-3">
          <button
            type="button"
            onClick={() => setLimit((prev) => prev + PAGE_SIZE)}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            Show earlier deliveries ({remaining} more)
          </button>
        </div>
      )}
    </section>
  );
}
