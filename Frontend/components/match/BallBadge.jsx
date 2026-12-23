"use client";

export function getBallOutcome(ball) {
  const totalRuns = (ball?.runsOffBat ?? 0) + (ball?.extras ?? 0);

  if (ball?.isWicket) {
    return {
      kind: "wicket",
      label: "W",
      feedLabel: "W",
      ariaLabel: "Wicket",
      cls: "bg-red-950 text-white border-red-950",
    };
  }

  if (!ball?.isLegal) {
    return {
      kind: "extra",
      label: `${totalRuns}ex`,
      feedLabel: "EX",
      ariaLabel: `${totalRuns} extra ${totalRuns === 1 ? "run" : "runs"}`,
      cls: "bg-amber-300 text-zinc-950 border-amber-400/70",
    };
  }

  const runs = ball?.runsOffBat ?? 0;

  if (runs === 6) {
    return {
      kind: "six",
      label: "6",
      feedLabel: "6",
      ariaLabel: "Six runs",
      cls: "bg-red-600 text-white border-red-600 shadow-2xs",
    };
  }

  if (runs === 4) {
    return {
      kind: "four",
      label: "4",
      feedLabel: "4",
      ariaLabel: "Four runs",
      cls: "bg-red-600 text-white border-red-600",
    };
  }

  return {
    kind: "run",
    label: String(runs),
    feedLabel: String(runs),
    ariaLabel: runs === 0 ? "Dot ball" : runs === 1 ? "1 run" : `${runs} runs`,
    cls: "bg-zinc-200/80 text-zinc-800 border-zinc-300/70",
  };
}

export function formatBallSummary(ball) {
  if (!ball) return "";
  if (ball.isWicket) {
    return `OUT! ${ball.batsman} dismissed by ${ball.bowler}.`;
  }
  const total = (ball.runsOffBat ?? 0) + (ball.extras ?? 0);
  if (!ball.isLegal) {
    return `Extra delivery — ${total} ${total === 1 ? "run" : "runs"} added.`;
  }
  if (total === 0) {
    return `Dot ball from ${ball.bowler} to ${ball.batsman}.`;
  }
  if (ball.runsOffBat === 4) {
    return `FOUR! ${ball.batsman} finds the boundary off ${ball.bowler}.`;
  }
  if (ball.runsOffBat === 6) {
    return `SIX! ${ball.batsman} launches ${ball.bowler} over the ropes.`;
  }
  return `${total} ${total === 1 ? "run" : "runs"} scored off ${ball.bowler}.`;
}

export default function BallBadge({ ball, variant = "feed" }) {
  const outcome = getBallOutcome(ball);
  const isScoreboard = variant === "scoreboard";
  const text = isScoreboard ? outcome.label : outcome.feedLabel;
  const sizeCls = isScoreboard
    ? "h-7 min-w-7 rounded-full px-1.5 text-[11px] font-semibold"
    : "h-8 w-8 rounded-full text-xs font-semibold";

  return (
    <span
      title={
        ball?.batsman && ball?.bowler
          ? `Ball #${ball.seq}: ${ball.batsman} vs ${ball.bowler} (${outcome.ariaLabel})`
          : outcome.ariaLabel
      }
      aria-label={outcome.ariaLabel}
      className={`inline-flex shrink-0 items-center justify-center border tabular-nums ${sizeCls} ${outcome.cls}`}
    >
      {text}
    </span>
  );
}
