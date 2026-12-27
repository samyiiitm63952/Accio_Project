"use client";

import { useState, useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  Bell,
  BellOff,
  CalendarDays,
  Code2,
  LogOut,
  MessageSquare,
  Plus,
  Radio,
  Sparkles,
  Trophy,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMatchSocket } from "@/hooks/useMatchSocket";
import { apiFetch } from "@/lib/utils";
import { StadiumHeroArtwork } from "@/components/match/HeroVisuals";
import Scoreboard from "@/components/match/Scoreboard";
import BallFeed from "@/components/match/BallFeed";
import InningsSummaryCard from "@/components/match/InningsSummaryCard";
import PredictionPanel from "@/components/match/PredictionPanel";
import FanChat from "@/components/match/FanChat";
import UpcomingMatches from "@/components/match/UpcomingMatches";
import AskMatch from "@/components/match/AskMatch";
import MeetDev from "@/components/dev/MeetDev";
import AuthModal from "@/components/auth/AuthModal";
import { ErrorBanner, StatusNotice } from "@/components/ui/StateNotice";

const WICKET_ALERT_KEY = "krikbuzz_wicket_alerts";
const WICKET_ALERT_EVENT = "krikbuzz-wicket-alerts-change";

function readWicketAlertsEnabled() {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(WICKET_ALERT_KEY) === "true";
  } catch {
    return false;
  }
}

function subscribeWicketAlerts(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(WICKET_ALERT_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(WICKET_ALERT_EVENT, callback);
  };
}

const NAV_TABS = [
  { id: "feed", label: "Live", ariaLabel: "Live Feed", Icon: Radio },
  { id: "predict", label: "Predict", ariaLabel: "Predictions", Icon: Trophy },
  { id: "chat", label: "Chat", ariaLabel: "Fan Chat", Icon: MessageSquare },
  { id: "upcoming", label: "Upcoming", ariaLabel: "Upcoming Matches", Icon: CalendarDays },
  { id: "ask", label: "Ask AI", ariaLabel: "Ask AI", Icon: Sparkles, accent: true },
  { id: "dev", label: "Meet Dev", ariaLabel: "Meet Dev", Icon: Code2 },
];

export default function Home() {
  const matchId = "demo";
  const [activeTab, setActiveTab] = useState("feed");
  const [authOpen, setAuthOpen] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState("");
  const [dismissedSummaryAt, setDismissedSummaryAt] = useState(null);
  const [wicketToast, setWicketToast] = useState(null);
  const tabRefs = useRef([]);
  const lastAlertedWicketSeqRef = useRef(0);

  const openAuth = useCallback(() => setAuthOpen(true), []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const wicketAlertsEnabled = useSyncExternalStore(
    subscribeWicketAlerts,
    readWicketAlertsEnabled,
    () => false
  );

  const { token, user, login, signup, updateProfile, logout } = useAuth();
  const {
    matchInfo,
    allMatches,
    balls,
    scoreboard,
    chats,
    inningsSummary,
    latestWicket,
    status,
    loading,
    error,
    isOffline,
    retry,
  } = useMatchSocket(matchId);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const toggleWicketAlerts = async () => {
    const next = !wicketAlertsEnabled;
    if (next && typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        await Notification.requestPermission().catch(() => {});
      }
    }
    try {
      localStorage.setItem(WICKET_ALERT_KEY, String(next));
      window.dispatchEvent(new Event(WICKET_ALERT_EVENT));
    } catch {
      // Ignore storage issues
    }
  };

  useEffect(() => {
    if (!latestWicket || latestWicket.seq <= lastAlertedWicketSeqRef.current) return;
    lastAlertedWicketSeqRef.current = latestWicket.seq;

    const summaryText = `WICKET! ${latestWicket.batsman} out off ${latestWicket.bowler} (${latestWicket.over}.${latestWicket.ballInOver} ov)`;
    const showTimer = setTimeout(() => setWicketToast(summaryText), 0);
    const hideTimer = setTimeout(() => setWicketToast(null), 6000);

    if (
      wicketAlertsEnabled &&
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      const notifOpts = {
        body: summaryText,
        icon: "/icon.svg",
        tag: `wicket-${latestWicket.seq}`,
      };
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.ready
          .then((reg) => reg.showNotification("KrikBuzz Live — Wicket!", notifOpts))
          .catch(() => {
            try {
              new Notification("KrikBuzz Live — Wicket!", notifOpts);
            } catch {
              // Ignore browser restriction
            }
          });
      } else {
        try {
          new Notification("KrikBuzz Live — Wicket!", notifOpts);
        } catch {
          // Ignore browser restriction
        }
      }
    }

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [latestWicket, wicketAlertsEnabled]);

  const handleTabKeyDown = (e, index) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (index + 1) % NAV_TABS.length;
      setActiveTab(NAV_TABS[next].id);
      tabRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (index - 1 + NAV_TABS.length) % NAV_TABS.length;
      setActiveTab(NAV_TABS[prev].id);
      tabRefs.current[prev]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveTab(NAV_TABS[0].id);
      tabRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      const last = NAV_TABS.length - 1;
      setActiveTab(NAV_TABS[last].id);
      tabRefs.current[last]?.focus();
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

  const bannerError = simError || (!isOffline ? error : "");
  const showScoreboard =
    activeTab === "feed" || activeTab === "predict" || activeTab === "chat";
  const showSummary =
    Boolean(inningsSummary) && inningsSummary.generatedAt !== dismissedSummaryAt;

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-zinc-900">
      {/* Compact Crimson Stadium Top Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#3b0408] via-[#7f0d16] to-[#b91c1c] text-white">
        <div className="relative mx-auto max-w-xl px-4 pb-11 pt-3.5">
          <StadiumHeroArtwork />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <h1 className="flex items-center">
              <Image
                src="/krikbuzz-title.png"
                alt="KrikBuzz Live"
                width={176}
                height={65}
                priority
                className="h-9 w-auto object-contain drop-shadow-xs sm:h-10"
              />
              <span className="sr-only">KrikBuzz Live</span>
            </h1>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleWicketAlerts}
                aria-pressed={wicketAlertsEnabled}
                aria-label={
                  wicketAlertsEnabled
                    ? "Disable wicket push notifications"
                    : "Enable wicket push notifications"
                }
                title={wicketAlertsEnabled ? "Wicket alerts on" : "Enable wicket alerts"}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                  wicketAlertsEnabled
                    ? "border-white bg-white text-red-700 shadow-xs"
                    : "border-white/25 bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {wicketAlertsEnabled ? (
                  <Bell className="h-3.5 w-3.5" strokeWidth={2.1} aria-hidden="true" />
                ) : (
                  <BellOff className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                )}
              </button>

              {user?.role === "admin" && (
                <button
                  type="button"
                  onClick={handleAdminSimulate}
                  disabled={simulating}
                  aria-label="Simulate next delivery"
                  className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
                  <span>{simulating ? "..." : "Ball"}</span>
                </button>
              )}

              {user ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("dev")}
                    aria-label="Open your profile"
                    className="inline-flex max-w-28 items-center gap-1.5 rounded-full border border-white/20 bg-white/15 py-1 pl-1.5 pr-2.5 text-xs font-medium text-white transition-colors hover:bg-white/25 sm:max-w-32"
                  >
                    {user.profilePhoto ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={user.profilePhoto}
                        alt=""
                        className="h-4 w-4 shrink-0 rounded-full object-cover ring-1 ring-white/50"
                      />
                    ) : (
                      <User className="h-3.5 w-3.5 shrink-0 text-rose-100" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span className="truncate">{user.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    aria-label="Log out"
                    className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    <LogOut className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    <span className="hidden sm:inline">Log out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={openAuth}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 shadow-xs transition-colors hover:bg-rose-50"
                >
                  <User className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Sign in</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Overlapping Hero */}
      <main className="relative z-10 mx-auto -mt-7 max-w-xl space-y-4 px-4 pb-24">
        {showScoreboard && (
          <Scoreboard
            matchInfo={matchInfo}
            scoreboard={scoreboard}
            balls={balls}
            status={status}
            isOffline={isOffline}
            onRefresh={retry}
          />
        )}

        {wicketToast && (
          <div
            role="status"
            aria-live="assertive"
            className="flex items-center justify-between gap-2 rounded-2xl border border-red-900/20 bg-red-950 px-3.5 py-2.5 text-xs font-medium text-white shadow-md"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Bell className="h-3.5 w-3.5 shrink-0 text-rose-300" strokeWidth={2} aria-hidden="true" />
              <span className="truncate">{wicketToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setWicketToast(null)}
              aria-label="Dismiss wicket alert"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-rose-200 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        )}

        {isOffline && (
          <StatusNotice
            tone="warning"
            message="Offline mode — showing last synced scorecard from device cache."
          />
        )}

        <ErrorBanner
          message={bannerError}
          onRetry={!simError && error ? retry : undefined}
        />

        <div
          id="panel-feed"
          role="tabpanel"
          aria-labelledby="tab-feed"
          hidden={activeTab !== "feed"}
          className="space-y-4"
        >
          {showSummary && (
            <InningsSummaryCard
              summary={inningsSummary}
              onDismiss={() => setDismissedSummaryAt(inningsSummary.generatedAt)}
            />
          )}
          <BallFeed balls={balls} loading={loading} />
        </div>

        <div
          id="panel-predict"
          role="tabpanel"
          aria-labelledby="tab-predict"
          hidden={activeTab !== "predict"}
        >
          <PredictionPanel
            matchId={matchId}
            matchInfo={matchInfo}
            scoreboard={scoreboard}
            balls={balls}
            token={token}
            user={user}
            onRequireAuth={openAuth}
          />
        </div>

        <div
          id="panel-chat"
          role="tabpanel"
          aria-labelledby="tab-chat"
          hidden={activeTab !== "chat"}
        >
          <FanChat
            matchId={matchId}
            chats={chats}
            token={token}
            user={user}
            onRequireAuth={openAuth}
          />
        </div>

        <div
          id="panel-upcoming"
          role="tabpanel"
          aria-labelledby="tab-upcoming"
          hidden={activeTab !== "upcoming"}
        >
          <UpcomingMatches
            matches={allMatches}
            loading={loading}
            onWatchLive={() => setActiveTab("feed")}
            onRefresh={retry}
          />
        </div>

        <div
          id="panel-ask"
          role="tabpanel"
          aria-labelledby="tab-ask"
          hidden={activeTab !== "ask"}
        >
          <AskMatch
            matchId={matchId}
            matchInfo={matchInfo}
            scoreboard={scoreboard}
            status={status}
            isOffline={isOffline}
          />
        </div>

        <div
          id="panel-dev"
          role="tabpanel"
          aria-labelledby="tab-dev"
          hidden={activeTab !== "dev"}
        >
          <MeetDev
            user={user}
            onRequireAuth={openAuth}
            onLogout={logout}
            onUpdateProfile={updateProfile}
          />
        </div>
      </main>

      {/* Fixed 6-Item Bottom Navigation Menu */}
      <nav
        aria-label="Primary match navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/90 bg-white/95 backdrop-blur-md"
      >
        <div
          role="tablist"
          aria-label="App sections"
          className="mx-auto grid max-w-xl grid-cols-6 items-end gap-0.5 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5"
        >
          {NAV_TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            const { Icon } = tab;

            if (tab.accent) {
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-label={tab.ariaLabel}
                  aria-selected={selected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className="group flex min-w-0 flex-col items-center justify-center gap-1 py-1 text-[10px] transition-colors sm:text-[11px]"
                >
                  <span
                    className={`-mt-4 flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition-transform sm:-mt-5 sm:h-12 sm:w-12 ${
                      selected
                        ? "scale-105 bg-red-700 text-white shadow-red-600/35 ring-4 ring-rose-100"
                        : "bg-red-600 text-white shadow-red-600/25 ring-4 ring-white group-hover:bg-red-700"
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span
                    className={`w-full truncate text-center leading-tight ${
                      selected
                        ? "font-semibold text-red-700"
                        : "font-medium text-zinc-700 group-hover:text-red-700"
                    }`}
                  >
                    {tab.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-0.5 w-5 rounded-full transition-opacity ${
                      selected ? "bg-red-600 opacity-100" : "opacity-0"
                    }`}
                  />
                </button>
              );
            }

            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`tab-${tab.id}`}
                role="tab"
                type="button"
                aria-label={tab.ariaLabel}
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 py-1 text-[10px] transition-colors sm:text-[11px] ${
                  selected
                    ? "font-semibold text-red-600"
                    : "font-normal text-zinc-600 hover:text-red-700"
                }`}
              >
                <span className="flex h-7 items-center justify-center">
                  <Icon
                    className="h-[18px] w-[18px]"
                    strokeWidth={selected ? 2.1 : 1.75}
                    aria-hidden="true"
                  />
                </span>
                <span className="w-full truncate text-center leading-tight">
                  {tab.label}
                </span>
                <span
                  aria-hidden="true"
                  className={`h-0.5 w-5 rounded-full transition-opacity ${
                    selected ? "bg-red-600 opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>

      <AuthModal
        open={authOpen}
        onClose={closeAuth}
        onLogin={login}
        onSignup={signup}
      />
    </div>
  );
}
