"use client";

function getBallPillStyle(ball) {
  if (ball.isWicket) {
    return { label: "W", cls: "bg-red-600 text-white border-red-400/40" };
  }
  if (!ball.isLegal) {
    return {
      label: `${(ball.runsOffBat ?? 0) + (ball.extras ?? 0)}ex`,
      cls: "bg-amber-500 text-zinc-950 border-amber-300/40",
    };
  }
  if (ball.runsOffBat === 6) {
    return { label: "6", cls: "bg-purple-600 text-white border-purple-400/40" };
  }
  if (ball.runsOffBat === 4) {
    return { label: "4", cls: "bg-emerald-600 text-white border-emerald-400/40" };
  }
  return {
    label: String(ball.runsOffBat ?? 0),
    cls: "bg-zinc-800 text-zinc-200 border-zinc-700",
  };
}

export default function Scoreboard({ matchInfo, scoreboard, balls = [], status, isOffline }) {
  const recentSix = balls.slice(0, 6).reverse();
  const teamA = matchInfo?.teamA || "IND";
  const teamB = matchInfo?.teamB || "AUS";
  const currentInnings = matchInfo?.currentInnings || 1;
  const battingTeam = currentInnings === 1 ? teamA : teamB;

  const statusMeta = isOffline
    ? { text: "OFFLINE", cls: "bg-zinc-800 text-zinc-300 border-zinc-700", dot: "bg-zinc-400" }
    : status === "live"
    ? {
        text: "LIVE",
        cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        dot: "bg-emerald-400 animate-pulse",
      }
    : status === "reconnecting"
    ? {
        text: "RECONNECTING",
        cls: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        dot: "bg-amber-400 animate-pulse",
      }
    : { text: "CONNECTING", cls: "bg-zinc-800 text-zinc-300 border-zinc-700", dot: "bg-zinc-400" };

  return (
    <section
      aria-label="Live scoreboard"
      className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 p-4 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-zinc-400">
            {matchInfo?.title || `${teamA} vs ${teamB} — Live Match`}
          </p>
          <div className="mt-0.5 flex items-center gap-2">
            <span className="text-sm font-bold tracking-wide text-white">
              {battingTeam} Batting
            </span>
            <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300">
              INN {currentInnings}
            </span>
          </div>
        </div>

        <span
          aria-live="polite"
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wider ${statusMeta.cls}`}
        >
          <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
          {statusMeta.text}
        </span>
      </div>

      <div className="mt-4 flex items-baseline justify-between">
        <div className="flex items-baseline gap-2.5" aria-live="polite">
          <span className="text-4xl font-extrabold tracking-tight text-white tabular-nums">
            {scoreboard?.runs ?? 0}/{scoreboard?.wickets ?? 0}
          </span>
          <span className="text-base font-semibold text-zinc-400 tabular-nums">
            ({scoreboard?.overs ?? "0.0"} ov)
          </span>
        </div>

        <div className="text-right">
          <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
            Run Rate
          </span>
          <span className="text-base font-bold text-emerald-400 tabular-nums">
            {Number(scoreboard?.runRate ?? 0).toFixed(2)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-3">
        <span className="shrink-0 text-[11px] font-medium text-zinc-400">
          Recent Balls
        </span>

        {recentSix.length === 0 ? (
          <span className="text-xs text-zinc-500">Waiting for delivery...</span>
        ) : (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {recentSix.map((ball) => {
              const pill = getBallPillStyle(ball);
              return (
                <span
                  key={ball.seq}
                  title={`Ball #${ball.seq}: ${ball.batsman} vs ${ball.bowler}`}
                  className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full border px-1.5 text-xs font-bold tabular-nums ${pill.cls}`}
                >
                  {pill.label}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
