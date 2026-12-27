"use client";

import { useState, useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import { API_BASE_URL, NEXT_PUBLIC_WS_URL } from "@/utils/data";

const DEFAULT_SCOREBOARD = {
  runs: 0,
  wickets: 0,
  legalBalls: 0,
  overs: "0.0",
  runRate: 0,
};

const CACHE_PREFIX = "krikbuzz_offline_";
const MAX_CACHED_BALLS = 20;
const MAX_IN_MEMORY_BALLS = 120;

function subscribeOnlineStatus(callback) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export const useMatchSocket = (matchId = "demo") => {
  const [matchInfo, setMatchInfo] = useState(null);
  const [allMatches, setAllMatches] = useState([]);
  const [balls, setBalls] = useState([]);
  const [scoreboard, setScoreboard] = useState(DEFAULT_SCOREBOARD);
  const [chats, setChats] = useState([]);
  const [inningsSummary, setInningsSummary] = useState(null);
  const [latestWicket, setLatestWicket] = useState(null);
  const [status, setStatus] = useState("connecting");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isOffline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => !navigator.onLine,
    () => false
  );

  const lastSeqRef = useRef(0);
  const [retryTick, setRetryTick] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setStatus("connecting");
    setLoading(true);
    setRetryTick((t) => t + 1);
  }, []);

  // Persist latest scorecard snapshot for PWA offline mode
  useEffect(() => {
    try {
      localStorage.setItem(
        `${CACHE_PREFIX}${matchId}`,
        JSON.stringify({
          matchInfo,
          scoreboard,
          balls: balls.slice(0, MAX_CACHED_BALLS),
          updatedAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [matchId, matchInfo, scoreboard, balls]);

  useEffect(() => {
    let ws;
    let timer;
    let active = true;

    lastSeqRef.current = 0;

    const hydrateFromCache = () => {
      try {
        const cached = localStorage.getItem(`${CACHE_PREFIX}${matchId}`);
        if (!cached) return false;
        const parsed = JSON.parse(cached);
        if (parsed.matchInfo) setMatchInfo(parsed.matchInfo);
        if (parsed.scoreboard) setScoreboard(parsed.scoreboard);
        if (Array.isArray(parsed.balls) && parsed.balls.length > 0) {
          setBalls(parsed.balls);
          const maxSeq = parsed.balls.reduce(
            (max, b) => (typeof b?.seq === "number" && b.seq > max ? b.seq : max),
            0
          );
          if (maxSeq > lastSeqRef.current) {
            lastSeqRef.current = maxSeq;
          }
        }
        return true;
      } catch {
        return false;
      }
    };

    const loadInitial = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        hydrateFromCache();
        if (active) setLoading(false);
        return;
      }

      try {
        const [matchesRes, chatRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/matches`),
          fetch(`${API_BASE_URL}/api/matches/${matchId}/chat`),
        ]);

        if (!active) return;

        if (matchesRes.ok) {
          const matchesData = await matchesRes.json();
          const list = matchesData.matches || [];
          setAllMatches(list);
          const current = list.find((m) => m.id === matchId);
          if (current) {
            setMatchInfo(current);
            if (current.scoreboard) setScoreboard(current.scoreboard);
            if (current.lastInningsSummary) setInningsSummary(current.lastInningsSummary);
          }
        }

        if (chatRes.ok) {
          const chatData = await chatRes.json();
          setChats(chatData.messages || []);
        }
      } catch {
        if (!active) return;
        const hasCache = hydrateFromCache();
        if (typeof navigator === "undefined" || navigator.onLine) {
          setError(
            hasCache
              ? "Unable to reach match server. Showing cached data."
              : "Unable to reach match server. Check your connection and retry."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const connect = () => {
      if (!active) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setStatus("reconnecting");
        return;
      }

      ws = new WebSocket(
        `${NEXT_PUBLIC_WS_URL}/ws?matchId=${encodeURIComponent(matchId)}&since=${lastSeqRef.current}`
      );

      ws.onopen = () => {
        if (!active) return;
        setStatus("live");
        setError(null);
      };

      ws.onerror = () => {
        if (!active) return;
        setStatus("reconnecting");
      };

      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === "ball" && msg.ball) {
            if (typeof msg.seq === "number" && msg.seq > lastSeqRef.current) {
              lastSeqRef.current = msg.seq;
            }
            setBalls((prev) =>
              prev.some((b) => b.seq === msg.ball.seq)
                ? prev
                : [msg.ball, ...prev].slice(0, MAX_IN_MEMORY_BALLS)
            );
            if (msg.scoreboard) {
              setScoreboard(msg.scoreboard);
              if (msg.ball.isWicket) {
                setLatestWicket({ ...msg.ball, receivedAt: Date.now() });
              }
            }
            setMatchInfo((prev) =>
              prev ? { ...prev, currentInnings: msg.ball.innings } : prev
            );
            setLoading(false);
          }

          if (msg.type === "innings_summary" && msg.summary) {
            setInningsSummary(msg.summary);
          }

          if (msg.type === "commentary") {
            setBalls((prev) =>
              prev.map((b) =>
                b.seq === msg.seq ? { ...b, commentary: msg.commentary } : b
              )
            );
          }

          if (msg.type === "chat" && msg.chat) {
            setChats((prev) =>
              prev.some((c) => c._id && c._id === msg.chat._id)
                ? prev
                : [...prev, msg.chat]
            );
          }
        } catch {
          // Ignore malformed message
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setStatus("reconnecting");
        if (typeof navigator === "undefined" || navigator.onLine) {
          timer = setTimeout(connect, 2000);
        }
      };
    };

    const handleOnline = () => {
      if (!active) return;
      clearTimeout(timer);
      setError(null);
      setStatus("connecting");
      loadInitial();
      if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
        connect();
      }
    };

    window.addEventListener("online", handleOnline);
    loadInitial();
    connect();

    return () => {
      active = false;
      window.removeEventListener("online", handleOnline);
      clearTimeout(timer);
      ws?.close();
    };
  }, [matchId, retryTick]);

  return {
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
  };
};
