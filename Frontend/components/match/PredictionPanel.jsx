"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils";
import { LoadingRows, EmptyState, ErrorBanner } from "@/components/ui/StateNotice";

const BUCKETS = [
  { id: "0-5", label: "0 – 5", hint: "Tight over" },
  { id: "6-10", label: "6 – 10", hint: "Balanced" },
  { id: "11+", label: "11+", hint: "Big over" },
];

export default function PredictionPanel({
  matchId,
  matchInfo,
  scoreboard,
  token,
  user,
  onRequireAuth,
}) {
  const currentInnings = matchInfo?.currentInnings || 1;
  const totalOvers = matchInfo?.totalOvers || 5;
  const currentOver = Math.floor((scoreboard?.legalBalls ?? 0) / 6);
  const nextOver = currentOver + 1 < totalOvers ? currentOver + 1 : currentOver;

  const [selectedOver, setSelectedOver] = useState(nextOver);
  const [selectedBucket, setSelectedBucket] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [lbLoading, setLbLoading] = useState(true);
  const [lbError, setLbError] = useState("");

  useEffect(() => {
    setSelectedOver(nextOver);
  }, [nextOver]);

  const fetchLeaderboard = useCallback(async () => {
    try {
      setLbError("");
      const data = await apiFetch(`/api/matches/${matchId}/leaderboard`);
      setLeaderboard(data.leaderboard || []);
    } catch (err) {
      setLbError(err.message || "Failed to load leaderboard");
    } finally {
      setLbLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard, currentOver]);

  const handlePredict = async (bucket) => {
    if (!token) {
      onRequireAuth();
      return;
    }

    setSelectedBucket(bucket);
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
      setFeedback({
        type: "success",
        text: `Locked "${bucket}" for Innings ${currentInnings}, Over ${selectedOver + 1}! (+10 exact, +3 adjacent)`,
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

  return (
    <div className="space-y-5">
      {/* Prediction Card */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">Predict Next Over Runs</h3>
            <p className="text-xs text-zinc-400">
              Innings {currentInnings} • Locks as soon as the over starts
            </p>
          </div>
          <label className="flex items-center gap-1.5 text-xs text-zinc-300">
            <span>Over</span>
            <select
              aria-label="Select over to predict"
              value={selectedOver}
              onChange={(e) => setSelectedOver(Number(e.target.value))}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-bold text-white focus:border-emerald-500 focus:outline-none"
            >
              {Array.from({ length: totalOvers }).map((_, ov) => (
                <option key={ov} value={ov}>
                  #{ov + 1} {ov <= currentOver ? "(Started/Live)" : "(Open)"}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {BUCKETS.map((b) => {
            const isSelected = selectedBucket === b.id;
            return (
              <button
                key={b.id}
                type="button"
                disabled={submitting}
                onClick={() => handlePredict(b.id)}
                className={`rounded-xl border p-3 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-500/20 text-white"
                    : "border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-zinc-600"
                } disabled:opacity-60`}
              >
                <span className="block text-base font-extrabold">{b.label}</span>
                <span className="mt-0.5 block text-[11px] text-zinc-400">{b.hint}</span>
              </button>
            );
          })}
        </div>

        {!token && (
          <p className="mt-3 text-xs text-zinc-400">
            <button
              type="button"
              onClick={onRequireAuth}
              className="font-semibold text-emerald-400 underline underline-offset-2"
            >
              Log in
            </button>{" "}
            to lock your prediction and climb the leaderboard.
          </p>
        )}

        {feedback && (
          <div
            role="alert"
            className={`mt-3 rounded-xl border px-3 py-2 text-xs ${
              feedback.type === "success"
                ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-200"
                : "border-amber-500/40 bg-amber-950/50 text-amber-200"
            }`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* Leaderboard */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Live Leaderboard</h3>
          <button
            type="button"
            onClick={fetchLeaderboard}
            className="rounded-lg border border-zinc-800 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            Refresh
          </button>
        </div>

        <ErrorBanner message={lbError} onRetry={fetchLeaderboard} />

        {lbLoading ? (
          <LoadingRows count={3} />
        ) : leaderboard.length === 0 ? (
          <EmptyState
            title="No scored predictions yet"
            subtitle="Points appear after an over finishes (10 pts exact, 3 pts adjacent)."
          />
        ) : (
          <ul className="divide-y divide-zinc-800/80">
            {leaderboard.map((entry) => {
              const isMe = user && (user._id === entry.userId || user.id === entry.userId);
              return (
                <li
                  key={entry.userId}
                  className={`flex items-center justify-between py-2.5 text-sm ${
                    isMe ? "text-emerald-300 font-semibold" : "text-zinc-200"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-zinc-300">
                      {entry.rank}
                    </span>
                    <span className="truncate">
                      {entry.name} {isMe && "(You)"}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-emerald-400 tabular-nums">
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
