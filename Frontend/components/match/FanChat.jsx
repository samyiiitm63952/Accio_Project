"use client";

import { useState, useRef, useEffect } from "react";
import { CheckCheck, MessageSquare, SendHorizontal } from "lucide-react";
import { apiFetch } from "@/lib/utils";
import { EmptyState, ErrorBanner } from "@/components/ui/StateNotice";

const MAX_CHAT_LEN = 300;

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "F";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ChatAvatar({ src, name, isMine }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src) && failedSrc !== src;

  if (showImage) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt={`${name} avatar`}
        onError={() => setFailedSrc(src)}
        className={`h-7 w-7 shrink-0 rounded-full object-cover ring-1 ${
          isMine ? "ring-rose-300" : "ring-zinc-200"
        }`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
        isMine
          ? "bg-red-600 text-white"
          : "border border-zinc-200 bg-zinc-100 text-zinc-700"
      }`}
    >
      {getInitials(name)}
    </span>
  );
}

export default function FanChat({ matchId, chats = [], token, user, onRequireAuth }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef(null);
  const shouldStickBottomRef = useRef(true);

  useEffect(() => {
    const el = listRef.current;
    if (!el || !shouldStickBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [chats.length]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldStickBottomRef.current = distanceFromBottom < 96;
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!token) {
      onRequireAuth();
      return;
    }

    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError("");
    shouldStickBottomRef.current = true;

    try {
      await apiFetch(`/api/matches/${matchId}/chat`, {
        method: "POST",
        token,
        body: { text: trimmed },
      });
      setText("");
    } catch (err) {
      if (err.status === 422) {
        setError("Message blocked by AI moderation. Please keep chat respectful.");
      } else if (err.status === 429) {
        setError("Slow down — limit is 5 messages per 10 seconds.");
      } else {
        setError(err.message || "Failed to send message");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      aria-labelledby="fan-chat-heading"
      className="flex h-[min(440px,calc(100dvh-22rem))] min-h-[260px] flex-col overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 pt-3">
        <div className="flex items-center gap-2 border-b-2 border-red-600 pb-2.5">
          <MessageSquare className="h-4 w-4 text-red-600" strokeWidth={2} aria-hidden="true" />
          <h2 id="fan-chat-heading" className="text-sm font-semibold tracking-tight text-red-700">
            Fan Chat
          </h2>
        </div>
        <span className="mb-2 rounded-full border border-red-200/80 bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-700 tabular-nums">
          AI Moderated · 5/10s
        </span>
      </div>

      <div
        ref={listRef}
        onScroll={handleScroll}
        aria-live="polite"
        className="kb-scroll flex-1 space-y-3 overflow-y-auto bg-zinc-50/50 p-3.5"
      >
        {chats.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="Chat is quiet"
            subtitle="Be the first fan to cheer for your team!"
          />
        ) : (
          chats.map((msg, idx) => {
            const isMine =
              Boolean(user) &&
              (msg.userId === user._id || msg.userId === user.id);
            const displayName = isMine
              ? user?.name || msg.userName || "You"
              : msg.userName || "Fan";
            const avatarSrc = (isMine ? user?.profilePhoto : null) || msg.userAvatar || "";

            return (
              <div
                key={msg._id || `${msg.createdAt}-${idx}`}
                className={`flex items-end gap-2 ${isMine ? "flex-row-reverse" : "flex-row"}`}
              >
                <ChatAvatar src={avatarSrc} name={displayName} isMine={isMine} />

                <div
                  className={`flex max-w-[78%] flex-col ${
                    isMine ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`w-full rounded-2xl px-3.5 py-2 shadow-2xs ${
                      isMine
                        ? "rounded-br-xs border border-rose-200/80 bg-rose-100/85 text-zinc-900"
                        : "rounded-bl-xs border border-zinc-200/90 bg-white text-zinc-900"
                    }`}
                  >
                    <span
                      className={`mb-0.5 block truncate text-[11px] font-semibold ${
                        isMine ? "text-right text-red-700" : "text-red-700"
                      }`}
                    >
                      {displayName}
                    </span>
                    <p className="break-words text-sm leading-snug text-zinc-800">
                      {msg.text}
                    </p>
                  </div>

                  {msg.createdAt && (
                    <div className="mt-1 flex items-center gap-1 px-1 text-[10px] text-zinc-500 tabular-nums">
                      <time dateTime={msg.createdAt}>
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                      {isMine && (
                        <CheckCheck
                          className="h-3 w-3 text-red-600"
                          strokeWidth={2.25}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="space-y-2 border-t border-zinc-100 bg-white p-3">
        <ErrorBanner message={error} />

        {!token ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2">
            <span className="text-xs font-normal text-zinc-700">
              Sign in to post in live fan chat.
            </span>
            <button
              type="button"
              onClick={onRequireAuth}
              className="shrink-0 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
            >
              Sign in
            </button>
          </div>
        ) : (
          <form onSubmit={handleSend} className="flex items-center gap-2">
            <label htmlFor="fan-chat-input" className="sr-only">
              Chat message
            </label>
            <input
              id="fan-chat-input"
              type="text"
              maxLength={MAX_CHAT_LEN}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message..."
              className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-500 transition-colors focus:border-red-500 focus:bg-white focus:outline-none"
            />
            {text.length >= 200 && (
              <span
                className={`shrink-0 text-[11px] font-medium tabular-nums ${
                  text.length >= 280 ? "text-red-700" : "text-zinc-500"
                }`}
              >
                {text.length}/{MAX_CHAT_LEN}
              </span>
            )}
            <button
              type="submit"
              disabled={sending || !text.trim()}
              aria-label={sending ? "Sending message" : "Send message"}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-xs transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-55"
            >
              <SendHorizontal className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
