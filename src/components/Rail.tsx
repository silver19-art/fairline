"use client";

import { cents } from "@/lib/odds";

type Props = {
  price: number; // market YES price, 0–1
  fair: number; // your YES probability, 0–1
  onChange?: (fair: number) => void;
  label?: string;
};

/** The 0–100¢ rail: market price vs your number, with the gap shaded. */
export function Rail({ price, fair, onChange, label = "Your chance of YES" }: Props) {
  const lo = Math.min(price, fair);
  const hi = Math.max(price, fair);
  const gapColor = fair > price ? "bg-yes" : "bg-no";
  const pos = (v: number) => `${(v * 100).toFixed(2)}%`;

  return (
    <div className="select-none">
      <div className="relative h-6 text-[13px] font-semibold">
        <span
          className="absolute -translate-x-1/2 whitespace-nowrap"
          style={{ left: `clamp(2.2rem, ${pos(price)}, calc(100% - 2.2rem))` }}
        >
          Market {cents(price)}
        </span>
      </div>
      <div className="relative h-11">
        <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-line" />
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <div key={t} className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-muted/40" style={{ left: pos(t) }} />
        ))}
        <div
          className={`absolute top-1/2 h-[9px] -translate-y-1/2 opacity-80 ${gapColor}`}
          style={{ left: pos(lo), width: `${((hi - lo) * 100).toFixed(2)}%` }}
        />
        <div className="absolute top-1/2 h-8 w-[3px] -translate-x-1/2 -translate-y-1/2 bg-ink" style={{ left: pos(price) }} />
        <div
          className={`absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-paper shadow-[0_0_0_2px_var(--color-ink)] ${
            fair > price ? "bg-yes" : fair < price ? "bg-no" : "bg-ink"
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
      <div className="relative h-6 text-[13px] font-semibold">
        <span
          className={`absolute -translate-x-1/2 whitespace-nowrap ${fair > price ? "text-yes" : fair < price ? "text-no" : ""}`}
          style={{ left: `clamp(2.2rem, ${pos(fair)}, calc(100% - 2.2rem))` }}
        >
          You {Math.round(fair * 100)}%
        </span>
      </div>
      <div className="mt-1 flex justify-between text-[12px] text-muted">
        <span>0¢</span>
        <span>50¢</span>
        <span>$1</span>
      </div>
    </div>
  );
}
