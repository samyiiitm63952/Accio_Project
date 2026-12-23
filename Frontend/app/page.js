"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMatchSocket } from "@/hooks/useMatchSocket";
import { apiFetch } from "@/lib/utils";
import Scoreboard from "@/components/match/Scoreboard";
import BallFeed from "@/components/match/BallFeed";
import PredictionPanel from "@/components/match/PredictionPanel";
import FanChat from "@/components/match/FanChat";
import AskMatch from "@/components/match/AskMatch";
import AuthModal from "@/components/auth/AuthModal";
import { ErrorBanner } from "@/components/ui/StateNotice";

const TABS = [
  { id: "feed", label: "Live Feed" },
  { id: "predict", label: "Predict & LB" },
  { id: "chat", label: "Fan Chat" },
  { id: "ask", label: "Ask AI" },
];

export default function Home() {
  const matchId = "demo";
  const [activeTab, setActiveTab] = useState("feed");
  const [authOpen, setAuthOpen] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState("");
  const tabRefs = useRef([]);

  const { token, user, login, signup, logout } = useAuth();
  const {
    matchInfo,
    balls,
    scoreboard,
    chats,
    status,
    loading,
    error,
    isOffline,
    retry,
  } = useMatchSocket(matchId);

  // Register lightweight PWA service worker for offline scorecard support
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const handleTabKeyDown = (e, index) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (index + 1) % TABS.length;
      setActiveTab(TABS[next].id);
      tabRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (index - 1 + TABS.length) % TABS.length;
      setActiveTab(TABS[prev].id);
      tabRefs.current[prev]?.focus();
    }
  };

  const handleAdminSimulate = async () => {
    if (!token || simulating) return;
    setSimulating(true);
    setSimError("");
    try {
      await apiFetch(`/api/matches/${matchId}/simulate`, {
        method: "POST",
        token,
        body: {},
      });
    } catch (err) {
      setSimError(err.message || "Simulate failed");
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-xs font-black text-zinc-950">
              KB
            </span>
            <h1 className="text-base font-extrabold tracking-tight text-white">
              Krikbuzz <span className="text-emerald-400">Live</span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {user?.role === "admin" && (
              <button
                type="button"
                onClick={handleAdminSimulate}
                disabled={simulating}
                className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25 disabled:opacity-60"
              >
                {simulating ? "..." : "+ Ball"}
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                <span className="max-w-24 truncate text-xs font-medium text-zinc-300">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Mobile-First Match Centre */}
      <main className="mx-auto max-w-lg space-y-4 px-4 py-4 pb-10">
        {isOffline && (
          <div
            role="status"
            className="rounded-xl border border-amber-500/40 bg-amber-950/50 px-3.5 py-2 text-xs text-amber-200"
          >
            Offline mode — showing last synced scorecard from device cache.
          </div>
        )}

        <ErrorBanner message={error || simError} onRetry={error ? retry : undefined} />

        <Scoreboard
          matchInfo={matchInfo}
          scoreboard={scoreboard}
          balls={balls}
          status={status}
          isOffline={isOffline}
        />

        {/* Accessible Navigation Tabs */}
        <nav aria-label="Match centre sections">
          <div
            role="tablist"
            aria-label="Match views"
            className="grid grid-cols-4 gap-1 rounded-xl border border-zinc-800 bg-zinc-900/90 p-1"
          >
            {TABS.map((tab, idx) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`rounded-lg py-2 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                    selected
                      ? "bg-emerald-500 text-zinc-950 shadow"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Active Tab Panel */}
        <section
          id={`panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
        >
          {activeTab === "feed" && <BallFeed balls={balls} loading={loading} />}
          {activeTab === "predict" && (
            <PredictionPanel
              matchId={matchId}
              matchInfo={matchInfo}
              scoreboard={scoreboard}
              token={token}
              user={user}
              onRequireAuth={() => setAuthOpen(true)}
            />
          )}
          {activeTab === "chat" && (
            <FanChat
              matchId={matchId}
              chats={chats}
              token={token}
              onRequireAuth={() => setAuthOpen(true)}
            />
          )}
          {activeTab === "ask" && <AskMatch matchId={matchId} />}
        </section>
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onLogin={login}
        onSignup={signup}
      />
    </div>
  );
}
