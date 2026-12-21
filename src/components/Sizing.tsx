"use client";

import { cents, pct, size, usd } from "@/lib/odds";

type Props = {
  fairYes: number;
  yesAsk: number;
  noAsk: number;
  bankroll: number;
  onBankroll: (n: number) => void;
  multiplier: number;
  onMultiplier: (n: number) => void;
};

const KELLY = [
  { v: 0.25, label: "¼ Kelly" },
  { v: 0.5, label: "½ Kelly" },
  { v: 1, label: "Full" },
];

export function Sizing({ fairYes, yesAsk, noAsk, bankroll, onBankroll, multiplier, onMultiplier }: Props) {
  const s = size(fairYes, yesAsk, noAsk, bankroll, multiplier);
  return (
    <div className="space-y-4">
      {s ? (
        <div className={`rounded-lg p-3 ${s.side === "yes" ? "bg-yes/10" : "bg-no/10"}`}>
          <div className="flex items-center justify-between gap-3">
            <span className={`text-[22px] font-bold tabular-nums ${s.side === "yes" ? "text-yes" : "text-no"}`}>
              {s.side.toUpperCase()} {cents(s.price)}
            </span>
            <span className={`rounded-md px-2 py-1 text-[12px] font-bold ${s.side === "yes" ? "bg-yes text-night" : "bg-no text-night"}`}>
              +{(s.edge * 100).toFixed(1)} pt edge
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Tile label="Bet" value={usd(s.stake)} big />
            <Tile label="Contracts" value={String(s.contracts)} />
            <Tile label="Exp. return" value={`+${pct(s.ev, 1)}`} />
          </div>
          <p className="mt-3 text-[13px] text-muted">
            {pct(s.fullKelly * multiplier, 1)} of your bankroll. Pays {usd(s.contracts)} if {s.side.toUpperCase()} hits.
          </p>
        </div>
      ) : (
        <div className="rounded-lg bg-card p-3">
          <p className="text-[16px] font-bold">No edge at your line</p>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            Your line is between the YES price ({cents(yesAsk)}) and the NO side ({cents(1 - noAsk)}), so both sides cost
            more than you think they&apos;re worth. Pass, or move your line.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 rounded-md border border-edge px-3 py-1.5 text-[13px] font-semibold">
          <span className="text-muted">Bankroll $</span>
          <input
            type="number"
            min={0}
            inputMode="decimal"
            value={bankroll || ""}
            onChange={(e) => onBankroll(Math.max(0, Number(e.target.value) || 0))}
            className="w-20 bg-transparent text-text outline-none"
            aria-label="Bankroll in dollars"
          />
        </label>
        <div className="flex rounded-md border border-edge p-0.5" role="group" aria-label="Kelly size">
          {KELLY.map((k) => (
            <button
              key={k.v}
              type="button"
              aria-pressed={multiplier === k.v}
              onClick={() => onMultiplier(k.v)}
              className={`rounded px-2.5 py-1 text-[12px] font-semibold ${multiplier === k.v ? "bg-text text-night" : "text-muted"}`}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="rounded-md bg-night/60 px-2.5 py-2">
      <p className="text-[11px] font-bold text-muted">{label}</p>
      <p className={`mt-0.5 font-bold leading-none tabular-nums ${big ? "text-[20px]" : "text-[17px]"}`}>{value}</p>
    </div>
  );
}
