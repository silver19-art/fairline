"use client";

import { cents } from "@/lib/odds";

type Props = {
  price: number; // market YES price, 0–1
  fair: number; // your YES probability, 0–1
  onChange?: (fair: number) => void;
  label?: string;
};

/** Your line vs the market's, on a 0–100 track. */
export function Rail({ price, fair, onChange, label = "Your chance of YES" }: Props) {
  const lo = Math.min(price, fair);
  const hi = Math.max(price, fair);
  const up = fair > price;
  const pos = (v: number) => `${(v * 100).toFixed(2)}%`;

  return (
    <div className="select-none">
      <div className="relative h-12">
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-raise" />
        <div
          className={`absolute top-1/2 h-2 -translate-y-1/2 rounded-full ${up ? "bg-yes" : "bg-no"}`}
          style={{ left: pos(lo), width: `${((hi - lo) * 100).toFixed(2)}%` }}
        />
        <div
          className="absolute top-1/2 h-9 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-text"
          style={{ left: pos(price) }}
        />
        <div
          className={`absolute top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-night ${
            up ? "bg-yes glow-yes" : fair < price ? "bg-no glow-no" : "bg-text"
          }`}
          style={{ left: pos(fair) }}
        />
        {onChange && (
          <input
            type="range"
            min={1}
            max={99}
            step={1}
            value={Math.round(fair * 100)}
            onChange={(e) => onChange(Number(e.target.value) / 100)}
            aria-label={label}
            aria-valuetext={`${Math.round(fair * 100)} percent`}
            className="rail-input absolute inset-0"
          />
        )}
      </div>
      <div className="mt-2 flex items-center justify-between text-[13px] font-bold">
        <span className="text-muted">
          Market <span className="text-text">{cents(price)}</span>
        </span>
        <span className={up ? "text-yes" : fair < price ? "text-no" : "text-muted"}>
          Your line {Math.round(fair * 100)}%
        </span>
      </div>
    </div>
  );
}
