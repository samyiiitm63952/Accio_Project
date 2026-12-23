"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { API_BASE_URL, NEXT_PUBLIC_WS_URL } from "@/utils/data";

const DEFAULT_SCOREBOARD = {
  runs: 0,
  wickets: 0,
  legalBalls: 0,
  overs: "0.0",
  runRate: 0,
};

const CACHE_PREFIX = "krikbuzz_offline_";

export const useMatchSocket = (matchId = "demo") => {
  const [matchInfo, setMatchInfo] = useState(null);
  const [balls, setBalls] = useState([]);
  const [scoreboard, setScoreboard] = useState(DEFAULT_SCOREBOARD);
  const [chats, setChats] = useState([]);
  const [status, setStatus] = useState("connecting");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(false);

  const lastSeqRef = useRef(0);
  const [retryTick, setRetryTick] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setStatus("connecting");
    setRetryTick((t) => t + 1);
  }, []);

  // Track browser online/offline state for PWA offline scorecard
  useEffect(() => {
    const updateOnline = () => setIsOffline(!navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  // Persist latest scorecard snapshot for offline mode
  useEffect(() => {
    try {
      localStorage.setItem(
        `${CACHE_PREFIX}${matchId}`,
        JSON.stringify({
          matchInfo,
          scoreboard,
          balls: balls.slice(0, 20),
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
    setBalls([]);
    setChats([]);
    setLoading(true);
    setError(null);

    // Load cached offline snapshot immediately if available
    try {
      const cached = localStorage.getItem(`${CACHE_PREFIX}${matchId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.matchInfo) setMatchInfo(parsed.matchInfo);
        if (parsed.scoreboard) setScoreboard(parsed.scoreboard);
        if (Array.isArray(parsed.balls) && parsed.balls.length > 0 && !navigator.onLine) {
          setBalls(parsed.balls);
        }
      }
    } catch {
      // Ignore cache read error
    }

    const loadInitial = async () => {
      try {
        const [matchesRes, chatRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/matches`),
          fetch(`${API_BASE_URL}/api/matches/${matchId}/chat`),
        ]);

        if (!active) return;

        if (matchesRes.ok) {
          const matchesData = await matchesRes.json();
          const current = (matchesData.matches || []).find((m) => m.id === matchId);
          if (current) {
            setMatchInfo(current);
            if (current.scoreboard) setScoreboard(current.scoreboard);
          }
        }

        if (chatRes.ok) {
          const chatData = await chatRes.json();
          setChats(chatData.messages || []);
        }
      } catch (err) {
        if (active) {
          setError("Unable to reach match server. Showing cached data if available.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const connect = () => {
      if (!active) return;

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
              prev.some((b) => b.seq === msg.ball.seq) ? prev : [msg.ball, ...prev]
            );
            if (msg.scoreboard) {
              setScoreboard(msg.scoreboard);
            }
            setMatchInfo((prev) =>
              prev ? { ...prev, currentInnings: msg.ball.innings } : prev
            );
            setLoading(false);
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
        if (active) {
          setStatus("reconnecting");
          timer = setTimeout(connect, 2000);
        }
      };
    };

    loadInitial();
    connect();

    return () => {
      active = false;
      clearTimeout(timer);
      ws?.close();
    };
  }, [matchId, retryTick]);

  return {
    matchInfo,
    balls,
    scoreboard,
    chats,
    status,
    loading,
    error,
    isOffline,
    retry,
  };
};
