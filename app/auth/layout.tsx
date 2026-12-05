import Link from "next/link";

/**
 * Decorative radar motif — concentric sweep rings with pulsing signal blips
 * in the three kind colors (paper/repo/architecture). Pure SVG + CSS.
 */
function RadarArt() {
  const blips = [
    { cx: 150, cy: 96, color: "#4EDEA3", delay: "0s" },
    { cx: 226, cy: 168, color: "#ADC6FF", delay: "0.8s" },
    { cx: 96, cy: 196, color: "#D0BCFF", delay: "1.6s" },
    { cx: 196, cy: 62, color: "#4EDEA3", delay: "2.2s" },
    { cx: 62, cy: 128, color: "#ADC6FF", delay: "1.1s" },
  ];

  return (
    <svg
      viewBox="0 0 300 300"
      className="w-full max-w-[320px]"
      role="img"
      aria-label="Radar sweep with detected signals"
    >
      {/* Rings */}
      {[140, 105, 70, 35].map((r) => (
        <circle
          key={r}
          cx="150"
          cy="150"
          r={r}
          fill="none"
          stroke="#2A3342"
          strokeWidth="1"
        />
      ))}
      {/* Crosshair */}
      <line x1="150" y1="10" x2="150" y2="290" stroke="#2A3342" strokeWidth="1" />
      <line x1="10" y1="150" x2="290" y2="150" stroke="#2A3342" strokeWidth="1" />
      {/* Sweep wedge — soft radial fade, slowly rotating clockwise */}
      <defs>
        <linearGradient id="sweepFade" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4EDEA3" stopOpacity="0.10" />
          <stop offset="85%" stopColor="#4EDEA3" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#4EDEA3" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="auth-sweep" style={{ transformOrigin: "150px 150px" }}>
        <path
          d="M150 150 L150 10 A140 140 0 0 1 249 51 Z"
          fill="url(#sweepFade)"
        />
      </g>
      {/* Blips — slow opacity pulse, staggered */}
      {blips.map((b, i) => (
        <g key={i} className="auth-blip" style={{ animationDelay: b.delay }}>
          <circle cx={b.cx} cy={b.cy} r="10" fill={b.color} opacity="0.15" />
          <circle cx={b.cx} cy={b.cy} r="4" fill={b.color} />
        </g>
      ))}
      {/* Center dot */}
      <circle cx="150" cy="150" r="3" fill="#4EDEA3" />
      <style>{`
        .auth-blip { animation: blip-pulse 3s ease-in-out infinite; }
        @keyframes blip-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        .auth-sweep { animation: sweep-rotate 9s linear infinite; }
        @keyframes sweep-rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-blip, .auth-sweep { animation: none; }
        }
      `}</style>
    </svg>
  );
}

/** Shared split-panel shell for all auth pages: brand panel + form slot. */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-svh bg-surface text-on-surface">
      {/* Ambient background: soft primary glow top-left + subtle grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 18% 30%, rgba(78,222,163,0.07), transparent 65%), radial-gradient(ellipse 45% 40% at 85% 75%, rgba(173,198,255,0.05), transparent 60%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(#2A3342 1px, transparent 1px), linear-gradient(90deg, #2A3342 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse 70% 60% at 30% 40%, black 30%, transparent 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 70% 60% at 30% 40%, black 30%, transparent 75%)",
        }}
      />

      {/* Panels sit as a centered composition; background stays full-bleed */}
      <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-5xl">
        {/* Brand panel — hidden on small screens; no divider, blends via glow */}
        <aside className="hidden w-[45%] flex-col px-10 py-12 lg:flex">
          <Link
            href="/"
            className="relative z-10 flex w-fit items-center gap-3 self-start"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md border border-primary/40 bg-surface-container-high text-primary">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <rect x="3" y="4" width="18" height="12" rx="2" />
                <path d="M8 20h8M12 16v4" />
              </svg>
            </span>
            <span className="font-display text-base font-bold">Ilmpulse</span>
          </Link>

          {/* Radar group — vertically centered against the form panel */}
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-10">
            <div
              className="anim-enter w-full max-w-[320px]"
              style={{ animationDelay: "60ms" }}
            >
              <RadarArt />
            </div>
            <p
              className="anim-enter max-w-sm text-center font-display text-xl font-bold leading-snug text-on-surface"
              style={{ animationDelay: "180ms" }}
            >
              Tracking the signals that matter,
              <span className="text-primary"> daily.</span>
            </p>
          </div>
        </aside>

        {/* Form panel */}
        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-12">
          <div
            className="anim-enter w-full max-w-sm"
            style={{ animationDelay: "120ms" }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
