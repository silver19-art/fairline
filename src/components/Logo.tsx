/**
 * Fairline mark: an F built from two lines. The white top arm is the market's line,
 * the green lower arm with a dot is yours. The space between them is the edge.
 */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#111018" />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.25" stroke="#2be38b" strokeOpacity="0.28" strokeWidth="1.5" />
      {/* stem */}
      <path d="M20 48V16" stroke="#f4f2ff" strokeWidth="7" strokeLinecap="round" />
      {/* market line */}
      <path d="M20 16H46" stroke="#f4f2ff" strokeWidth="7" strokeLinecap="round" />
      {/* your line: rises off the stem */}
      <path d="M20 34L30 34L37 28" stroke="#2be38b" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="44" cy="28" r="5.5" fill="#2be38b" />
    </svg>
  );
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="text-[21px] font-[850] tracking-[-0.035em]" style={{ fontStretch: "88%" }}>
        Fairline
      </span>
    </span>
  );
}
