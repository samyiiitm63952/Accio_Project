"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/utils";
import { ErrorBanner } from "@/components/ui/StateNotice";

const SAMPLE_QUESTIONS = [
  "Who is the top scorer?",
  "How many wickets have fallen?",
  "What is the current run rate?",
  "Who is the top bowler?",
];

export default function AskMatch({ matchId }) {
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState([]);
  const [interactionId, setInteractionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);

  useEffect(() => {
    const hasSpeech =
      typeof window !== "undefined" &&
      ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
    setVoiceSupported(hasSpeech);
  }, []);

  const askQuestion = async (rawQuestion) => {
    const q = (rawQuestion ?? question).trim();
    if (!q || loading) return;

    setLoading(true);
    setError("");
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
      setError("Voice input failed or permission denied.");
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  };

  return (
    <section
      aria-label="Ask the match AI assistant"
      className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-4"
    >
      <div>
        <h3 className="text-sm font-bold text-white">Ask the Match (Grounded AI)</h3>
        <p className="text-xs text-zinc-400">
          Answers strictly from verified match stats — never invents numbers.
        </p>
      </div>

      {/* Quick chips */}
      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => askQuestion(q)}
            className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-xs text-zinc-300 transition hover:border-emerald-500 hover:text-emerald-300 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Q&A History */}
      <div className="space-y-3 max-h-72 overflow-y-auto">
        {history.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-500">
            Ask a question above or tap a quick prompt.
          </p>
        ) : (
          history.map((item, i) => (
            <div key={i} className="space-y-1.5 rounded-xl bg-zinc-950 p-3 border border-zinc-800">
              <p className="text-xs font-semibold text-emerald-400">Q: {item.question}</p>
              <p className="text-sm text-zinc-100 leading-relaxed">{item.answer}</p>
            </div>
          ))
        )}
        {loading && (
          <div className="h-12 rounded-xl bg-zinc-950 border border-zinc-800 animate-pulse" />
        )}
      </div>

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
          placeholder="Ask about top scorer, run rate, wickets..."
          className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
        />
        {voiceSupported && (
          <button
            type="button"
            onClick={startVoiceInput}
            aria-label={listening ? "Listening..." : "Ask with voice"}
            title="Voice Ask"
            className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
              listening
                ? "border-red-500 bg-red-500/20 text-red-300 animate-pulse"
                : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-emerald-500"
            }`}
          >
            {listening ? "🎙️..." : "🎙️"}
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
        >
          Ask
        </button>
      </form>
    </section>
  );
}
