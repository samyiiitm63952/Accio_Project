"use client";

import { useId } from "react";

export default function TeamCrest({ code = "IND", size = "md" }) {
  const clipId = useId();
  const normalized = String(code).trim().toUpperCase();
  const dim = size === "sm" ? "h-8 w-8" : "h-11 w-11";

  if (normalized === "IND") {
    return (
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className={`${dim} shrink-0 rounded-full ring-1 ring-zinc-200 shadow-2xs`}
      >
        <clipPath id={clipId}>
          <circle cx="24" cy="24" r="24" />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          <rect width="48" height="16" y="0" fill="#FF9933" />
          <rect width="48" height="16" y="16" fill="#FFFFFF" />
          <rect width="48" height="16" y="32" fill="#138808" />
          <circle cx="24" cy="24" r="5.5" fill="none" stroke="#000080" strokeWidth="1.2" />
          <circle cx="24" cy="24" r="1.2" fill="#000080" />
          <g stroke="#000080" strokeWidth="0.7">
            <line x1="24" y1="18.8" x2="24" y2="29.2" />
            <line x1="18.8" y1="24" x2="29.2" y2="24" />
            <line x1="20.3" y1="20.3" x2="27.7" y2="27.7" />
            <line x1="27.7" y1="20.3" x2="20.3" y2="27.7" />
          </g>
        </g>
      </svg>
    );
  }

  if (normalized === "AUS") {
    return (
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className={`${dim} shrink-0 rounded-full ring-1 ring-zinc-200 shadow-2xs`}
      >
        <clipPath id={clipId}>
          <circle cx="24" cy="24" r="24" />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          <rect width="48" height="48" fill="#012169" />
          {/* Canton Union Jack */}
          <rect width="24" height="22" fill="#012169" />
          <path d="M0 0L24 22M24 0L0 22" stroke="#FFFFFF" strokeWidth="3.6" />
          <path d="M0 0L24 22M24 0L0 22" stroke="#C8102E" strokeWidth="1.8" />
          <path d="M12 0V22M0 11H24" stroke="#FFFFFF" strokeWidth="5.4" />
          <path d="M12 0V22M0 11H24" stroke="#C8102E" strokeWidth="3" />
          {/* Commonwealth & Southern Cross stars */}
          <circle cx="13" cy="34" r="3" fill="#FFFFFF" />
          <circle cx="35" cy="14" r="2" fill="#FFFFFF" />
          <circle cx="30" cy="23" r="1.8" fill="#FFFFFF" />
          <circle cx="40" cy="22" r="1.8" fill="#FFFFFF" />
          <circle cx="35" cy="34" r="2.2" fill="#FFFFFF" />
          <circle cx="38" cy="28" r="1.2" fill="#FFFFFF" />
        </g>
      </svg>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-semibold tracking-wide text-white ring-1 ring-red-700/20 shadow-2xs`}
    >
      {normalized.slice(0, 3)}
    </span>
  );
}
