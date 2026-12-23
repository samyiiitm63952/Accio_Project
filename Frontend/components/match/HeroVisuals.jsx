"use client";

export function BrandMark() {
  return (
    <svg
      viewBox="0 0 36 32"
      aria-hidden="true"
      className="h-7 w-8 shrink-0"
      fill="none"
    >
      {/* Speed trails */}
      <path
        d="M2 10.5H12M1 16H10.5M3 21.5H12.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.9"
      />
      {/* Cricket ball */}
      <circle cx="22.5" cy="16" r="9.5" fill="#FFFFFF" />
      <path
        d="M17.5 9.2C20.5 13 20.5 19 17.5 22.8M27.5 9.2C24.5 13 24.5 19 27.5 22.8"
        stroke="#B91C1C"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function StadiumHeroArtwork() {
  return (
    <svg
      viewBox="0 0 320 180"
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 h-full w-auto max-w-none select-none opacity-85"
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
    >
      <defs>
        <radialGradient id="stadium-glow" cx="72%" cy="38%" r="55%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#b91c1c" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="stadium-arc" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="50%" stopColor="#fecaca" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
        </linearGradient>
      </defs>

      <rect width="320" height="180" fill="url(#stadium-glow)" />

      {/* Subtle stadium seating & floodlight arcs */}
      <path
        d="M80 148C140 112 230 105 320 122"
        stroke="url(#stadium-arc)"
        strokeWidth="1.5"
      />
      <path
        d="M95 162C155 128 240 122 320 136"
        stroke="url(#stadium-arc)"
        strokeWidth="1.2"
      />
      <circle cx="152" cy="46" r="18" fill="#fca5a5" opacity="0.08" />
      <circle cx="152" cy="46" r="4" fill="#fee2e2" opacity="0.35" />
      <circle cx="292" cy="34" r="22" fill="#fca5a5" opacity="0.08" />

      {/* Stylized batter silhouette in motion */}
      <g fill="#2b0408" opacity="0.58">
        {/* Bat raised through follow-through */}
        <path d="M236 52L292 22L296 29L242 60Z" />
        {/* Helmet / head */}
        <circle cx="215" cy="54" r="10.5" />
        {/* Torso & arms */}
        <path d="M204 68C209 64 222 64 229 68L240 58L245 64L232 82L230 108L202 108L200 84Z" />
        {/* Pads / legs */}
        <path d="M202 108L192 152H206L215 118L227 152H241L230 108Z" />
      </g>
    </svg>
  );
}

export function CricketAiBotArt() {
  return (
    <svg
      viewBox="0 0 88 92"
      aria-hidden="true"
      className="h-20 w-20 shrink-0 select-none"
      fill="none"
    >
      {/* Subtle ground shadow */}
      <ellipse cx="46" cy="85" rx="22" ry="4" fill="#450a0a" opacity="0.25" />
      {/* Antenna */}
      <line x1="46" y1="8" x2="46" y2="16" stroke="#fecdd3" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="46" cy="7" r="3.5" fill="#ffffff" />
      {/* Head */}
      <rect x="24" y="15" width="44" height="30" rx="14" fill="#ffffff" />
      <rect x="30" y="21" width="32" height="18" rx="8" fill="#18181b" />
      {/* Glowing eyes */}
      <circle cx="39" cy="30" r="3" fill="#ffffff" />
      <circle cx="53" cy="30" r="3" fill="#ffffff" />
      {/* Side ear pods */}
      <rect x="19" y="25" width="5" height="10" rx="2.5" fill="#fda4af" />
      <rect x="68" y="25" width="5" height="10" rx="2.5" fill="#fda4af" />
      {/* Torso */}
      <rect x="31" y="47" width="30" height="24" rx="11" fill="#ffffff" />
      <circle cx="46" cy="59" r="5" fill="#dc2626" opacity="0.16" />
      <circle cx="46" cy="59" r="2.6" fill="#dc2626" />
      {/* Left arm holding cricket ball */}
      <path d="M31 53C23 53 19 49 17 44" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
      <circle cx="15" cy="39" r="7.5" fill="#b91c1c" stroke="#fecaca" strokeWidth="1.5" />
      <path d="M12 34C14.5 37 14.5 41 12 44" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
      {/* Right arm */}
      <path d="M61 53C67 55 70 60 69 65" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
      {/* Feet */}
      <rect x="34" y="71" width="9" height="10" rx="4.5" fill="#ffffff" />
      <rect x="49" y="71" width="9" height="10" rx="4.5" fill="#ffffff" />
    </svg>
  );
}
