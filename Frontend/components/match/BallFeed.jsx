"use client";

import { LoadingRows, EmptyState } from "@/components/ui/StateNotice";

function getBadge(ball) {
  if (ball.isWicket) return { text: "W", cls: "bg-red-600 text-white" };
  if (!ball.isLegal) return { text: "EX", cls: "bg-amber-500 text-zinc-950" };
  if (ball.runsOffBat === 6) return { text: "6", cls: "bg-purple-600 text-white" };
  if (ball.runsOffBat === 4) return { text: "4", cls: "bg-emerald-600 text-white" };
  return { text: String(ball.runsOffBat ?? 0), cls: "bg-zinc-800 text-zinc-200" };
}

export default function BallFeed({ balls = [], loading }) {
  if (loading && balls.length === 0) {
    return <LoadingRows count={5} />;
  }

  if (balls.length === 0) {
    return (
      <EmptyState
        title="No deliveries yet"
        subtitle="Live balls will appear here automatically every few seconds."
      />
    );
  }

  const visibleBalls = balls.slice(0, 30);

  return (
    <div className="space-y-2.5" aria-label="Ball-by-ball commentary feed">
      {visibleBalls.map((ball) => {
        const badge = getBadge(ball);
        return (
          <article
            key={ball.seq}
            className="rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-3.5 transition hover:border-zinc-700"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span className="font-mono font-semibold text-emerald-400">
                    {ball.over}.{ball.ballInOver}
                  </span>
                  <span>•</span>
                  <span className="truncate font-medium text-zinc-200">
                    {ball.bowler} to {ball.batsman}
                  </span>
                  <span className="ml-auto text-[10px] text-zinc-500 tabular-nums">
                    #{ball.seq}
                  </span>
                </div>

                <p className="mt-1.5 text-sm leading-relaxed text-zinc-100">
                  {ball.commentary ? (
                    ball.commentary
                  ) : (
                    <span className="text-zinc-400">
                      {ball.isWicket
                        ? `WICKET! ${ball.batsman} dismissed by ${ball.bowler}.`
                        : `${ball.runsOffBat + ball.extras} run(s) off the delivery.`}
                    </span>
                  )}
                </p>
              </div>

              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${badge.cls}`}
              >
                {badge.text}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
