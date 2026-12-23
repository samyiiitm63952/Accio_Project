"use client";

import { useState, useRef, useEffect } from "react";
import { apiFetch } from "@/lib/utils";
import { EmptyState, ErrorBanner } from "@/components/ui/StateNotice";

export default function FanChat({ matchId, chats = [], token, onRequireAuth }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!token) {
      onRequireAuth();
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) return;

    setSending(true);
    setError("");

    try {
      await apiFetch(`/api/matches/${matchId}/chat`, {
        method: "POST",
        token,
        body: { text: trimmed },
      });
      setText("");
    } catch (err) {
      if (err.status === 422) {
        setError("Message blocked by AI moderation. Keep chat respectful.");
      } else if (err.status === 429) {
        setError("Slow down! Rate limit is 5 messages per 10 seconds.");
      } else {
        setError(err.message || "Failed to send message");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      aria-label="Live fan chat"
      className="flex h-[420px] flex-col rounded-2xl border border-zinc-800 bg-zinc-900/70"
    >
      <div className="border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-white">Fan Chat</h3>
        <span className="text-[11px] text-zinc-400">AI Moderated • 5 msgs / 10s</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {chats.length === 0 ? (
          <EmptyState
            title="Chat is quiet"
            subtitle="Be the first fan to cheer for your team!"
          />
        ) : (
          chats.map((msg, idx) => (
            <div
              key={msg._id || `${msg.createdAt}-${idx}`}
              className="rounded-xl bg-zinc-950/90 border border-zinc-800/80 px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-400">
                  {msg.userName || "Fan"}
                </span>
                {msg.createdAt && (
                  <span className="text-[10px] text-zinc-500">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-zinc-100 break-words">{msg.text}</p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-zinc-800 p-3 space-y-2">
        <ErrorBanner message={error} />

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <label htmlFor="fan-chat-input" className="sr-only">
            Chat message
          </label>
          <input
            id="fan-chat-input"
            type="text"
            maxLength={300}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={token ? "Cheer on the match..." : "Log in to join fan chat"}
            className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
          >
            {sending ? "..." : "Send"}
          </button>
        </form>
      </div>
    </section>
  );
}
