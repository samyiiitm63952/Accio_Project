"use client";

import { useState, useEffect, useCallback } from "react";
import { Lock, RefreshCw, Trophy } from "lucide-react";
import { apiFetch } from "@/lib/utils";
import {
  LoadingRows,
  EmptyState,
  ErrorBanner,
  StatusNotice,
} from "@/components/ui/StateNotice";

const BUCKETS = [
  { id: "0-5", label: "0 – 5", hint: "Tight over" },
  { id: "6-10", label: "6 – 10", hint: "Balanced" },
  { id: "11+", label: "11+", hint: "Big over" },
];

export default function PredictionPanel({
  matchId,
  matchInfo,
  scoreboard,
  balls = [],
  token,
  user,
  onRequireAuth,
}) {
  const currentInnings = matchInfo?.currentInnings || 1;
  const totalOvers = matchInfo?.totalOvers || 5;
  const legalBalls = scoreboard?.legalBalls ?? 0;
  const currentOver = Math.floor(legalBalls / 6);

  const currentInningsOvers = new Set();
  for (const ball of balls) {
    if (ball.innings !== currentInnings) break;
    currentInningsOvers.add(ball.over);
  }

  const isOverStarted = (ov) =>
    ov < currentOver ||
    (ov === currentOver && legalBalls > 0) ||
    currentInningsOvers.has(ov);

  let defaultOpenOver = totalOvers - 1;
  for (let ov = 0; ov < totalOvers; ov += 1) {
    if (!isOverStarted(ov)) {
      defaultOpenOver = ov;
      break;
    }
  }

  const [customOverByInnings, setCustomOverByInnings] = useState({});
  const selectedOver = customOverByInnings[currentInnings] ?? defaultOpenOver;
  const selectedOverStarted = isOverStarted(selectedOver);

  const [lockedByOver, setLockedByOver] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [lbLoading, setLbLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lbError, setLbError] = useState("");

  const selectionKey = `${currentInnings}-${selectedOver}`;
  const lockedBucket = lockedByOver[selectionKey] || "";

  const fetchLeaderboard = useCallback(
    async ({ manual = false } = {}) => {
      if (manual) setRefreshing(true);
      try {
        const data = await apiFetch(`/api/matches/${matchId}/leaderboard`);
        setLeaderboard(data.leaderboard || []);
        setLbError("");
      } catch (err) {
        setLbError(err.message || "Failed to load leaderboard");
      } finally {
        setLbLoading(false);
        if (manual) setRefreshing(false);
      }
    },
    [matchId]
  );

  useEffect(() => {
    let active = true;
    apiFetch(`/api/matches/${matchId}/leaderboard`)
      .then((data) => {
        if (!active) return;
        setLeaderboard(data.leaderboard || []);
        setLbError("");
      })
      .catch((err) => {
        if (!active) return;
        setLbError(err.message || "Failed to load leaderboard");
      })
      .finally(() => {
        if (active) setLbLoading(false);
      });
    return () => {
      active = false;
    };
  }, [matchId, currentOver, currentInnings]);

  const handleOverChange = (nextOver) => {
    setCustomOverByInnings((prev) => ({
      ...prev,
      [currentInnings]: nextOver,
    }));
    setFeedback(null);
  };

  const handlePredict = async (bucket) => {
    if (!token) {
      onRequireAuth();
      return;
    }
    if (selectedOverStarted || submitting) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      await apiFetch(`/api/matches/${matchId}/predictions`, {
        method: "POST",
        token,
        body: {
          innings: currentInnings,
          over: Number(selectedOver),
          bucket,
        },
      });
      setLockedByOver((prev) => ({ ...prev, [selectionKey]: bucket }));
      setFeedback({
        type: "success",
        text: `Locked "${bucket}" for Innings ${currentInnings}, Over #${selectedOver + 1}. (+10 exact, +3 adjacent)`,
      });
      fetchLeaderboard();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Could not save prediction",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const allOversStarted = Array.from({ length: totalOvers }).every((_, ov) =>
    isOverStarted(ov)
  );

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="predict-heading"
        className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="predict-heading" className="text-base font-semibold tracking-tight text-zinc-900">
              Predict Next Over
            </h2>
            <p className="mt-0.5 text-xs text-zinc-600">
              Innings {currentInnings} · Locks on first delivery
            </p>
          </div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-700">
            <span>Over</span>
            <select
              aria-label="Select over to predict"
              value={selectedOver}
              onChange={(e) => handleOverChange(Number(e.target.value))}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 tabular-nums transition-colors focus:border-red-500 focus:bg-white focus:outline-none"
            >
              {Array.from({ length: totalOvers }).map((_, ov) => (
                <option key={ov} value={ov}>
                  #{ov + 1} {isOverStarted(ov) ? "(Locked)" : "(Open)"}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-3.5 grid grid-cols-3 gap-2.5">
          {BUCKETS.map((b) => {
            const isSelected = lockedBucket === b.id;
            const disabled = submitting || selectedOverStarted;
            return (
              <button
                key={b.id}
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                onClick={() => handlePredict(b.id)}
                className={`rounded-xl border px-2 py-3 text-center transition-colors ${
                  isSelected
                    ? "border-red-600 bg-red-600 text-white shadow-xs"
                    : "border-zinc-200 bg-zinc-50 text-zinc-900 hover:border-red-300 hover:bg-red-50"
                } disabled:cursor-not-allowed disabled:opacity-55`}
              >
                <span className="block text-base font-semibold tabular-nums">
                  {b.label}
                </span>
                <span
                  className={`mt-0.5 block text-[11px] font-normal ${
                    isSelected ? "text-red-50" : "text-zinc-600"
                  }`}
                >
                  {b.hint}
                </span>
              </button>
            );
          })}
        </div>

        {selectedOverStarted && (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-normal text-zinc-600">
            <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-500" strokeWidth={2} aria-hidden="true" />
            {allOversStarted
              ? `All overs in Innings ${currentInnings} have started. Predictions reopen next innings.`
              : `Over #${selectedOver + 1} has started — pick an open over above to predict.`}
          </p>
        )}

        {!token && (
          <p className="mt-3 text-xs text-zinc-600">
            <button
              type="button"
              onClick={onRequireAuth}
              className="font-medium text-red-700 underline decoration-red-300 underline-offset-2 hover:text-red-800"
            >
              Sign in
            </button>{" "}
            to lock your prediction and climb the leaderboard.
          </p>
        )}

        {feedback && (
          <div className="mt-3">
            <StatusNotice
              tone={feedback.type === "success" ? "success" : "error"}
              message={feedback.text}
            />
          </div>
        )}
      </section>

      <section
        aria-labelledby="leaderboard-heading"
        className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="leaderboard-heading" className="text-base font-semibold tracking-tight text-zinc-900">
            Live Leaderboard
          </h2>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => fetchLeaderboard({ manual: true })}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={2}
              aria-hidden="true"
            />
            {refreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>

        <ErrorBanner message={lbError} onRetry={() => fetchLeaderboard({ manual: true })} />

        {lbLoading ? (
          <LoadingRows count={3} />
        ) : leaderboard.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No scored predictions yet"
            subtitle="Points appear once an over completes (10 pts exact, 3 pts adjacent)."
          />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {leaderboard.map((entry) => {
              const isMe = user && (user._id === entry.userId || user.id === entry.userId);
              const rankCls =
                entry.rank === 1
                  ? "bg-red-600 text-white"
                  : entry.rank <= 3
                  ? "bg-red-100 text-red-800"
                  : "bg-zinc-100 text-zinc-700";

              return (
                <li
                  key={entry.userId}
                  className={`flex items-center justify-between gap-3 py-2.5 text-sm ${
                    isMe ? "font-semibold text-red-700" : "text-zinc-900"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${rankCls}`}
                    >
                      {entry.rank}
                    </span>
                    <span className="truncate">
                      {entry.name}
                      {isMe && (
                        <span className="ml-1.5 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-700">
                          You
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="shrink-0 font-semibold text-red-700 tabular-nums">
                    {entry.points} pts
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
