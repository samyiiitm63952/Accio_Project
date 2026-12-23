"use client";

import { useState, useSyncExternalStore } from "react";
import { Bell, BellRing, CalendarDays, Radio, RefreshCw } from "lucide-react";
import TeamCrest from "@/components/match/TeamCrest";
import { EmptyState, LoadingRows } from "@/components/ui/StateNotice";

const REMINDER_KEY = "krikbuzz_match_reminders";
const REMINDER_EVENT = "krikbuzz-reminders-change";
const EMPTY_REMINDERS = {};

let cachedRaw = null;
let cachedParsed = EMPTY_REMINDERS;

function readRemindersSnapshot() {
  if (typeof window === "undefined") return EMPTY_REMINDERS;
  try {
    const raw = localStorage.getItem(REMINDER_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    cachedParsed = raw ? JSON.parse(raw) : EMPTY_REMINDERS;
    return cachedParsed;
  } catch {
    return EMPTY_REMINDERS;
  }
}

function subscribeReminders(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(REMINDER_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(REMINDER_EVENT, callback);
  };
}

export default function UpcomingMatches({
  matches = [],
  loading,
  onWatchLive,
  onRefresh,
}) {
  const reminders = useSyncExternalStore(
    subscribeReminders,
    readRemindersSnapshot,
    () => EMPTY_REMINDERS
  );
  const [refreshing, setRefreshing] = useState(false);

  const upcomingList = matches.filter((m) => m.status === "upcoming");
  const liveList = matches.filter((m) => m.status === "live");

  const toggleReminder = (id) => {
    const next = { ...reminders, [id]: !reminders[id] };
    try {
      localStorage.setItem(REMINDER_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(REMINDER_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const handleRefresh = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 400);
    }
  };

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="upcoming-matches-heading"
        className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2
            id="upcoming-matches-heading"
            className="text-base font-semibold tracking-tight text-zinc-900"
          >
            Upcoming Matches
          </h2>
          {onRefresh && (
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              {refreshing ? "Refreshing" : "Refresh"}
            </button>
          )}
        </div>

        {loading && matches.length === 0 ? (
          <LoadingRows count={2} />
        ) : upcomingList.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No upcoming fixtures scheduled"
            subtitle="Upcoming matches added to the match server will appear here automatically."
          />
        ) : (
          <div className="space-y-2.5">
            {upcomingList.map((match) => {
              const isReminded = Boolean(reminders[match.id]);
              return (
                <article
                  key={match.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/60 p-3"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="truncate text-xs font-medium text-zinc-600">
                      {match.title}
                      {match.totalOvers ? ` · ${match.totalOvers} ov` : ""}
                    </p>
                    <div className="flex items-center gap-2">
                      <TeamCrest code={match.teamA} size="sm" />
                      <span className="text-sm font-semibold text-zinc-900">
                        {match.teamA}
                      </span>
                      <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-700">
                        vs
                      </span>
                      <span className="text-sm font-semibold text-zinc-900">
                        {match.teamB}
                      </span>
                      <TeamCrest code={match.teamB} size="sm" />
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-pressed={isReminded}
                    onClick={() => toggleReminder(match.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      isReminded
                        ? "border border-red-200 bg-red-50 text-red-700"
                        : "bg-red-600 text-white hover:bg-red-700"
                    }`}
                  >
                    {isReminded ? (
                      <BellRing className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Bell className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{isReminded ? "Notified" : "Notify Me"}</span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {liveList.length > 0 && (
        <section
          aria-labelledby="live-now-heading"
          className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3
              id="live-now-heading"
              className="text-sm font-semibold tracking-tight text-zinc-900"
            >
              Live Now
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
              LIVE
            </span>
          </div>

          <div className="space-y-2.5">
            {liveList.map((match) => (
              <article
                key={match.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-rose-200/80 bg-rose-50/40 p-3"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="truncate text-xs font-medium text-zinc-600">
                    {match.title}
                  </p>
                  <div className="flex items-center gap-2">
                    <TeamCrest code={match.teamA} size="sm" />
                    <span className="text-sm font-semibold text-zinc-900">
                      {match.teamA}
                    </span>
                    <span className="text-xs text-zinc-500">vs</span>
                    <span className="text-sm font-semibold text-zinc-900">
                      {match.teamB}
                    </span>
                    <TeamCrest code={match.teamB} size="sm" />
                  </div>
                </div>

                {onWatchLive && (
                  <button
                    type="button"
                    onClick={onWatchLive}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700"
                  >
                    <Radio className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>Watch Live</span>
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
