"use client";

import { LogOut, Mail, ShieldCheck, User } from "lucide-react";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "F";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function MeetDev({ user, onRequireAuth, onLogout }) {
  return (
    <div className="space-y-4">
      {/* User Profile Card (populated after login) */}
      {user ? (
        <section
          aria-labelledby="user-profile-heading"
          className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-semibold text-white shadow-2xs"
              >
                {getInitials(user.name)}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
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
                    <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-500" strokeWidth={1.9} aria-hidden="true" />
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
        </section>
      ) : (
        <section
          aria-labelledby="user-profile-signin-heading"
          className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-red-700"
            >
              <User className="h-4 w-4" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <h2
                id="user-profile-signin-heading"
                className="text-sm font-semibold text-zinc-900"
              >
                Your Profile
              </h2>
              <p className="text-xs font-normal text-zinc-600">
                Sign in to view your account profile here.
              </p>
            </div>
          </div>

          {onRequireAuth && (
            <button
              type="button"
              onClick={onRequireAuth}
              className="shrink-0 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700"
            >
              Sign in
            </button>
          )}
        </section>
      )}

      {/* Developer Intro Card (intentionally left blank) */}
      <section
        aria-labelledby="meet-dev-heading"
        className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs"
      >
        <h2
          id="meet-dev-heading"
          className="text-base font-semibold tracking-tight text-zinc-900"
        >
          Meet Dev
        </h2>

        {/* Developer intro space intentionally left blank */}
        <div
          aria-label="Developer introduction"
          className="mt-4 min-h-[240px] rounded-xl border border-dashed border-zinc-200 bg-zinc-50/40"
        />
      </section>
    </div>
  );
}
