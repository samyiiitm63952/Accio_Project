"use client";

import Image from "next/image";
import { Code2, LogOut, Mail, ShieldCheck, User } from "lucide-react";

const DEV_PROFILE = {
  name: "Samad",
  role: "Full-Stack Developer · KrikBuzz Live",
  avatar: "/dev-avatar.jpg",
  description:
    "Built KrikBuzz Live to deliver sub-second cricket score updates, gap-free WebSocket ball replay, live over predictions, moderated fan chat, and strictly grounded AI match Q&A.",
  stack: [
    "Next.js 16",
    "React 19",
    "Express 5",
    "WebSockets",
    "MongoDB",
    "Gemini AI",
  ],
};

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "F";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function MeetDev({ user, onRequireAuth, onLogout }) {
  if (user) {
    return (
      <section
        aria-labelledby="user-profile-heading"
        className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              aria-hidden="true"
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-semibold text-white shadow-2xs"
            >
              {getInitials(user.name)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="user-profile-heading"
                  className="truncate text-base font-semibold tracking-tight text-zinc-900"
                >
                  {user.name}
                </h2>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-medium capitalize text-red-700">
                  <ShieldCheck className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                  {user.role || "fan"}
                </span>
              </div>
              {user.email && (
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-normal text-zinc-600">
                  <Mail
                    className="h-3.5 w-3.5 shrink-0 text-zinc-500"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                  <span className="truncate">{user.email}</span>
                </p>
              )}
            </div>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Log out</span>
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-zinc-100 pt-4">
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2.5">
            <span className="block text-[11px] font-normal text-zinc-600">Account Role</span>
            <span className="mt-0.5 block text-sm font-medium capitalize text-zinc-900">
              {user.role || "fan"}
            </span>
          </div>
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2.5">
            <span className="block text-[11px] font-normal text-zinc-600">Session</span>
            <span className="mt-0.5 block text-sm font-medium text-red-700">
              Signed in
            </span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="meet-dev-heading"
        className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs"
      >
        <div className="bg-gradient-to-br from-[#680910] via-[#991b1b] to-[#dc2626] p-5 text-white">
          <div className="flex items-center gap-4">
            <Image
              src={DEV_PROFILE.avatar}
              alt={`${DEV_PROFILE.name} portrait`}
              width={160}
              height={160}
              className="h-20 w-20 shrink-0 rounded-2xl object-cover object-top ring-2 ring-white/80 shadow-md"
            />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-100">
                <Code2 className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                <span>Meet Dev</span>
              </div>
              <h2
                id="meet-dev-heading"
                className="mt-1.5 truncate text-lg font-semibold tracking-tight text-white"
              >
                {DEV_PROFILE.name}
              </h2>
              <p className="text-xs font-normal text-rose-100">
                {DEV_PROFILE.role}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-sm leading-relaxed font-normal text-zinc-700">
            {DEV_PROFILE.description}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {DEV_PROFILE.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-rose-200/80 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-red-700"
              >
                {tech}
              </span>
            ))}
          </div>

          {onRequireAuth && (
            <div className="flex items-center justify-between gap-3 border-t border-zinc-100 pt-4">
              <div className="flex items-center gap-2 text-xs font-normal text-zinc-600">
                <User className="h-4 w-4 shrink-0 text-red-600" strokeWidth={2} aria-hidden="true" />
                <span>Sign in to view your personal profile here.</span>
              </div>
              <button
                type="button"
                onClick={onRequireAuth}
                className="shrink-0 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700"
              >
                Sign in
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
