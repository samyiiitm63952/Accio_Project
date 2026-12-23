"use client";

import { RotateCw, Target } from "lucide-react";
import BallBadge from "@/components/match/BallBadge";
import TeamCrest from "@/components/match/TeamCrest";

function getRecentInningsBalls(balls, currentInnings) {
  const recent = [];
  for (const ball of balls) {
    if (ball.innings !== currentInnings) break;
    recent.push(ball);
    if (recent.length === 6) break;
  }
  return recent.reverse();
}

function getCompletedInningsOneScore(balls) {
  let idx = 0;
  while (idx < balls.length && balls[idx].innings === 2) {
    idx += 1;
  }
  if (idx >= balls.length || balls[idx].innings !== 1) return null;

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  while (idx < balls.length && balls[idx].innings === 1) {
    const b = balls[idx];
    runs += (b.runsOffBat ?? 0) + (b.extras ?? 0);
    if (b.isWicket) wickets += 1;
    if (b.isLegal) legalBalls += 1;
    idx += 1;
  }

  const completedOvers = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return {
    runs,
    wickets,
    legalBalls,
    overs: `${completedOvers}.${rem}`,
  };
}

export default function Scoreboard({
  matchInfo,
  scoreboard,
  balls = [],
  status,
  isOffline,
  onRefresh,
}) {
  const teamA = matchInfo?.teamA || "IND";
  const teamB = matchInfo?.teamB || "AUS";
  const currentInnings = matchInfo?.currentInnings || 1;
  const totalOvers = matchInfo?.totalOvers || 5;
  const totalLegalLimit = totalOvers * 6;
  const currentRuns = scoreboard?.runs ?? 0;
  const currentWickets = scoreboard?.wickets ?? 0;
  const currentLegalBalls = scoreboard?.legalBalls ?? 0;
  const currentOvers = scoreboard?.overs ?? "0.0";
  const runRate = Number(scoreboard?.runRate ?? 0).toFixed(2);
  const ballsRemaining = Math.max(0, totalLegalLimit - currentLegalBalls);

  const recentSix = getRecentInningsBalls(balls, currentInnings);
  const inn1Summary = currentInnings === 2 ? getCompletedInningsOneScore(balls) : null;

  let statusLine = `${teamA} batting · CRR ${runRate} · ${ballsRemaining} ${
    ballsRemaining === 1 ? "ball" : "balls"
  } left`;
  let progressPct = Math.min(100, Math.round((currentLegalBalls / totalLegalLimit) * 100));

  if (currentInnings === 2) {
    if (inn1Summary) {
      const target = inn1Summary.runs + 1;
      const runsNeeded = Math.max(0, target - currentRuns);
      progressPct = Math.min(100, Math.round((currentRuns / target) * 100));
      if (runsNeeded === 0) {
        statusLine = `${teamB} reached target (${target}) · CRR ${runRate}`;
      } else {
        statusLine = `${teamB} need ${runsNeeded} ${
          runsNeeded === 1 ? "run" : "runs"
        } in ${ballsRemaining} ${ballsRemaining === 1 ? "ball" : "balls"}`;
      }
    } else {
      statusLine = `${teamB} chasing · CRR ${runRate} · ${ballsRemaining} ${
        ballsRemaining === 1 ? "ball" : "balls"
      } left`;
    }
  }

  const statusMeta = isOffline
    ? { text: "OFFLINE", cls: "bg-zinc-800 text-white", dot: "bg-zinc-300" }
    : status === "live"
    ? { text: "LIVE", cls: "bg-red-600 text-white", dot: "bg-white animate-pulse" }
    : status === "reconnecting"
    ? {
        text: "RECONNECTING",
        cls: "bg-amber-300 text-zinc-950",
        dot: "bg-zinc-900 animate-pulse",
      }
    : { text: "CONNECTING", cls: "bg-zinc-200 text-zinc-800", dot: "bg-zinc-600" };

  return (
    <section
      aria-labelledby="scoreboard-match-title"
      className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-lg shadow-zinc-900/8"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-live="polite"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${statusMeta.cls}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} aria-hidden="true" />
            {statusMeta.text}
          </span>
          <h2
            id="scoreboard-match-title"
            className="truncate text-xs font-medium text-zinc-700"
          >
            {matchInfo?.title || `${teamA} vs ${teamB} — Live Match`}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="text-xs font-medium text-zinc-600 tabular-nums">
            {currentOvers} ov
          </span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Reconnect live match stream"
              title="Reconnect match feed"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-red-600 transition-colors hover:bg-red-50"
            >
              <RotateCw className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Team Face-Off with Vertical Divider */}
      <div className="mt-3.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5" aria-live="polite">
        {/* Team A */}
        <div className="flex min-w-0 items-center gap-2.5">
          <TeamCrest code={teamA} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold tracking-wide text-zinc-700">
                {teamA}
              </span>
              {currentInnings === 1 && (
                <span
                  aria-label="Currently batting"
                  className="h-1.5 w-1.5 rounded-full bg-red-600"
                />
              )}
            </div>
            {currentInnings === 1 ? (
              <>
                <p className="text-2xl font-semibold leading-tight tracking-tight text-zinc-900 tabular-nums sm:text-[26px]">
                  {currentRuns}/{currentWickets}
                </p>
                <p className="text-[11px] font-normal text-zinc-600 tabular-nums">
                  ({currentOvers} ov)
                </p>
              </>
            ) : inn1Summary ? (
              <>
                <p className="text-2xl font-semibold leading-tight tracking-tight text-zinc-900 tabular-nums sm:text-[26px]">
                  {inn1Summary.runs}/{inn1Summary.wickets}
                </p>
                <p className="text-[11px] font-normal text-zinc-600 tabular-nums">
                  ({inn1Summary.overs} ov)
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-zinc-600">1st Inn</p>
                <p className="text-[11px] font-normal text-zinc-500">Completed</p>
              </>
            )}
          </div>
        </div>

        {/* Vertical Hairline Divider */}
        <div aria-hidden="true" className="h-11 w-px bg-zinc-200" />

        {/* Team B */}
        <div className="flex min-w-0 items-center justify-end gap-2.5 text-right">
          <div className="min-w-0">
            <div className="flex items-center justify-end gap-1.5">
              {currentInnings === 2 && (
                <span
                  aria-label="Currently batting"
                  className="h-1.5 w-1.5 rounded-full bg-red-600"
                />
              )}
              <span className="text-xs font-semibold tracking-wide text-zinc-700">
                {teamB}
              </span>
            </div>
            {currentInnings === 2 ? (
              <>
                <p className="text-2xl font-semibold leading-tight tracking-tight text-zinc-900 tabular-nums sm:text-[26px]">
                  {currentRuns}/{currentWickets}
                </p>
                <p className="text-[11px] font-normal text-zinc-600 tabular-nums">
                  ({currentOvers} ov)
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-zinc-600">Yet to bat</p>
                <p className="text-[11px] font-normal text-zinc-500 tabular-nums">
                  ({totalOvers}.0 ov)
                </p>
              </>
            )}
          </div>
          <TeamCrest code={teamB} />
        </div>
      </div>

      {/* Soft Rose Situation Pill + Slim Progress Track */}
      <div className="mt-3.5 space-y-2">
        <div className="flex items-center justify-center gap-1.5 rounded-full border border-rose-200/80 bg-rose-50 px-3 py-1.5">
          <Target className="h-3.5 w-3.5 shrink-0 text-red-600" strokeWidth={2.25} aria-hidden="true" />
          <p className="truncate text-xs font-medium text-red-800 tabular-nums">
            {statusLine}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="h-1.5 w-full overflow-hidden rounded-full bg-red-100"
        >
          <div
            className="h-full rounded-full bg-red-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Recent Balls */}
      <div className="mt-3 flex items-center justify-between gap-2.5 border-t border-zinc-100 pt-2.5">
        <span className="shrink-0 text-[11px] font-medium text-zinc-600">
          Recent Balls
        </span>

        {recentSix.length === 0 ? (
          <span className="text-xs text-zinc-500">Waiting for delivery...</span>
        ) : (
          <div className="kb-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {recentSix.map((ball) => (
              <BallBadge key={ball.seq} ball={ball} variant="scoreboard" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
