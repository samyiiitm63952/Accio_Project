"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { Mic, SendHorizontal, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/utils";
import { BrandMark, CricketAiBotArt } from "@/components/match/HeroVisuals";
import { ErrorBanner } from "@/components/ui/StateNotice";

const SAMPLE_QUESTIONS = [
  "Who is the top scorer?",
  "How many wickets have fallen?",
  "What is the current run rate?",
  "Who is the top bowler?",
];

const emptySubscribe = () => () => {};
const getVoiceSupport = () =>
  "SpeechRecognition" in window || "webkitSpeechRecognition" in window;

export default function AskMatch({ matchId, matchInfo, scoreboard, status, isOffline }) {
  const [question, setQuestion] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [history, setHistory] = useState([]);
  const [interactionId, setInteractionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const threadRef = useRef(null);

  const voiceSupported = useSyncExternalStore(
    emptySubscribe,
    getVoiceSupport,
    () => false
  );

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [history.length, pendingQuestion]);

  const askQuestion = async (rawQuestion) => {
    const q = (rawQuestion ?? question).trim();
    if (!q || loading) return;

    setLoading(true);
    setError("");
    setPendingQuestion(q);
    setQuestion("");

    try {
      const data = await apiFetch(`/api/matches/${matchId}/ask`, {
        method: "POST",
        body: {
          question: q,
          ...(interactionId ? { previousInteractionId: interactionId } : {}),
        },
      });
      if (data.interactionId) setInteractionId(data.interactionId);
      setHistory((prev) => [...prev, { question: q, answer: data.answer }]);
    } catch (err) {
      setError(err.message || "Unable to get answer right now");
    } finally {
      setPendingQuestion("");
      setLoading(false);
    }
  };

  const startVoiceInput = () => {
    if (!voiceSupported || listening) return;
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    setError("");

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setQuestion(transcript);
        askQuestion(transcript);
      }
    };
    recognition.onerror = () => {
      setError("Voice input unavailable or permission denied. Try typing your question.");
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  };

  const teamA = matchInfo?.teamA || "IND";
  const teamB = matchInfo?.teamB || "AUS";
  const currentInnings = matchInfo?.currentInnings || 1;
  const battingTeam = currentInnings === 1 ? teamA : teamB;
  const liveLabel = isOffline
    ? "OFFLINE"
    : status === "live"
    ? "LIVE"
    : status === "reconnecting"
    ? "RECONNECTING"
    : "CONNECTING";

  return (
    <div className="space-y-4">
      {/* Compact Live Score Context Strip */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-200/90 bg-white px-4 py-2.5 shadow-md shadow-zinc-900/6">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
              status === "live" && !isOffline
                ? "bg-red-600 text-white"
                : "bg-zinc-200 text-zinc-800"
            }`}
          >
            {status === "live" && !isOffline && (
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
            )}
            {liveLabel}
          </span>
          <span className="truncate text-xs font-medium text-zinc-700">
            {teamA} vs {teamB} · {battingTeam}
          </span>
        </div>
        <span className="shrink-0 text-xs font-semibold text-zinc-900 tabular-nums">
          {scoreboard?.runs ?? 0}/{scoreboard?.wickets ?? 0}{" "}
          <span className="font-normal text-zinc-600">({scoreboard?.overs ?? "0.0"} ov)</span>
        </span>
      </div>

      {/* Crimson Ask AI Cricket Expert Card */}
      <section
        aria-labelledby="ask-match-heading"
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#991b1b] via-[#dc2626] to-[#be123c] p-5 text-white shadow-md shadow-red-900/15"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 id="ask-match-heading" className="text-xl font-semibold tracking-tight text-white">
                  Ask AI
                </h2>
                <Sparkles className="h-4 w-4 text-rose-200" strokeWidth={2} aria-hidden="true" />
              </div>
              <p className="text-xs font-medium text-rose-100">
                Your Cricket Expert · Grounded Match Stats
              </p>
            </div>
            <div className="rounded-xl bg-white/95 px-3.5 py-2.5 text-xs leading-relaxed font-normal text-zinc-700 shadow-xs">
              Ask anything about this match — answers use only verified live stats.
            </div>
          </div>
          <CricketAiBotArt />
        </div>

        <div className="mt-3.5 flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => askQuestion(q)}
              className="rounded-full border border-white/25 bg-red-950/35 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* Spacious Conversational Thread + Composer */}
      <section
        aria-label="Ask AI conversation"
        className="flex h-[min(460px,calc(100dvh-23rem))] min-h-[300px] flex-col overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs"
      >
        <div
          ref={threadRef}
          aria-live="polite"
          className="kb-scroll flex-1 space-y-4 overflow-y-auto bg-zinc-50/50 p-4"
        >
          {/* Welcome KrikBuzz AI intro message */}
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 shadow-2xs"
            >
              <span className="scale-[0.55]">
                <BrandMark />
              </span>
            </span>
            <div className="min-w-0 max-w-[85%] space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-zinc-800">KrikBuzz AI</span>
                <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
                  AI
                </span>
              </div>
              <div className="rounded-2xl rounded-tl-xs border border-zinc-200/90 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-zinc-700 shadow-2xs">
                Hi! Tap a quick prompt above or ask me about top scorers, wickets, run rate, or recent deliveries.
              </div>
            </div>
          </div>

          {history.map((item, i) => (
            <div key={i} className="space-y-3">
              {/* User Question Bubble */}
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-xs border border-rose-200/80 bg-rose-100/85 px-3.5 py-2.5 text-sm font-normal text-zinc-900 shadow-2xs">
                  {item.question}
                </div>
              </div>

              {/* KrikBuzz AI Bubble */}
              <div className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 shadow-2xs"
                >
                  <span className="scale-[0.55]">
                    <BrandMark />
                  </span>
                </span>
                <div className="min-w-0 max-w-[85%] space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-zinc-800">KrikBuzz AI</span>
                    <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
                      AI
                    </span>
                  </div>
                  <div className="rounded-2xl rounded-tl-xs border border-zinc-200/90 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-zinc-800 shadow-2xs">
                    {item.answer}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {pendingQuestion && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-xs border border-rose-200/80 bg-rose-100/85 px-3.5 py-2.5 text-sm font-normal text-zinc-900 shadow-2xs">
                  {pendingQuestion}
                </div>
              </div>
              <div
                role="status"
                aria-label="Looking up match answer"
                className="flex items-start gap-2.5"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600"
                >
                  <span className="scale-[0.55]">
                    <BrandMark />
                  </span>
                </span>
                <div className="w-56 space-y-1.5 rounded-2xl rounded-tl-xs border border-zinc-200 bg-white p-3 animate-pulse">
                  <div className="h-3.5 w-4/5 rounded bg-zinc-200" />
                  <div className="h-3.5 w-3/5 rounded bg-zinc-100" />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t border-zinc-100 bg-white p-3.5">
          <ErrorBanner message={error} />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion();
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor="ask-match-input" className="sr-only">
              Ask a question about the match
            </label>
            <input
              id="ask-match-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="E.g. Who is the top scorer?"
              className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-sm text-zinc-900 placeholder:text-zinc-500 transition-colors focus:border-red-500 focus:bg-white focus:outline-none"
            />
            {voiceSupported && (
              <button
                type="button"
                onClick={startVoiceInput}
                aria-label={listening ? "Listening for question" : "Ask with voice"}
                aria-pressed={listening}
                title={listening ? "Listening..." : "Ask with voice"}
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  listening
                    ? "border-red-600 bg-red-600 text-white animate-pulse"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                }`}
              >
                <Mic className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !question.trim()}
              aria-label={loading ? "Asking AI" : "Ask AI"}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-xs transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-55"
            >
              <SendHorizontal className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
