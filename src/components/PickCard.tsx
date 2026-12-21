"use client";

import { cents } from "@/lib/odds";

type Props = {
  name: string;
  price: number | null;
  sub?: string;
  move?: number | null;
  selected?: boolean;
  onSelect?: () => void;
};

export function PickCard({ name, price, sub, move, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group relative flex min-h-[132px] flex-col justify-between rounded-2xl p-4 text-left transition-transform active:scale-[0.98] ${
        selected ? "glow-yes bg-raise" : "bg-card hover:bg-raise"
      }`}
    >
      <span className="punch line-clamp-2 text-[22px] uppercase">{name}</span>
      <span className="mt-3 flex items-end justify-between gap-2">
        <span className="num text-[40px] leading-none">{price !== null ? cents(price) : "–"}</span>
        {move !== undefined && move !== null && Math.round(move * 100) !== 0 && (
          <span className={`text-[13px] font-black ${move > 0 ? "text-yes" : "text-no"}`}>
            {move > 0 ? "▲" : "▼"} {Math.abs(Math.round(move * 100))}¢
          </span>
        )}
      </span>
      {sub && <span className="mt-1 text-[12px] font-semibold text-muted">{sub}</span>}
      {selected && (
        <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-yes text-[13px] font-black text-night">
          ✓
        </span>
      )}
    </button>
  );
}
