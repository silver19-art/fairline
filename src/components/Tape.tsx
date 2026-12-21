import Link from "next/link";

export type TapeItem = { title: string; outcome: string; price: number | null; move: number | null; url: string };

/** Scrolling ticker of today's biggest movers. Pauses on hover; static for reduced motion. */
export function Tape({ items }: { items: TapeItem[] }) {
  if (items.length === 0) return null;
  const row = items.map((it, i) => (
    <Link
      key={`${it.url}-${i}`}
      href={`/check?url=${encodeURIComponent(it.url)}`}
      className="flex shrink-0 items-center gap-2 px-5 text-[13px] font-bold hover:text-text"
    >
      <span className="max-w-[22ch] truncate text-text/85">{it.outcome || it.title}</span>
      <span className="num text-text">{it.price !== null ? `${Math.round(it.price * 100)}¢` : ""}</span>
      {it.move !== null && (
        <span className={it.move > 0 ? "text-yes" : "text-no"}>
          {it.move > 0 ? "▲" : "▼"}
          {Math.abs(Math.round(it.move * 100))}
        </span>
      )}
    </Link>
  ));
  return (
    <div className="group relative overflow-hidden border-b border-edge/70 bg-night py-2.5 text-muted">
      <div className="flex w-max animate-[tape_60s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        <div className="flex">{row}</div>
        <div className="flex" aria-hidden>
          {row}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-night" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-night" />
    </div>
  );
}
