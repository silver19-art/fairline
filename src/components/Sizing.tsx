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
        <div className={`rounded-2xl p-4 ${s.side === "yes" ? "bg-yes/12" : "bg-no/12"}`}>
          <div className="flex items-center justify-between gap-3">
            <span className={`punch-i text-[34px] ${s.side === "yes" ? "text-yes" : "text-no"}`}>
              {s.side.toUpperCase()} {cents(s.price)}
            </span>
            <span className={`rounded-full px-3 py-1 text-[13px] font-black ${s.side === "yes" ? "bg-yes text-night" : "bg-no text-night"}`}>
              +{(s.edge * 100).toFixed(1)} EDGE
            </span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Tile label="Bet" value={usd(s.stake)} big />
            <Tile label="Contracts" value={String(s.contracts)} />
            <Tile label="Exp. return" value={`+${pct(s.ev, 1)}`} />
          </div>
          <p className="mt-3 text-[13px] text-muted">
            {pct(s.fullKelly * multiplier, 1)} of your bankroll. Pays {usd(s.contracts)} if {s.side.toUpperCase()} hits.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-raise p-4">
          <p className="punch-i text-[28px] text-muted">NO EDGE</p>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            Your line is between the YES price ({cents(yesAsk)}) and the NO side ({cents(1 - noAsk)}), so both sides cost
            more than you think they&apos;re worth. Pass, or move your line.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 rounded-xl bg-raise px-3 py-2 text-[14px] font-bold">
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
        <div className="flex rounded-xl bg-raise p-1" role="group" aria-label="Kelly size">
          {KELLY.map((k) => (
            <button
              key={k.v}
              type="button"
              aria-pressed={multiplier === k.v}
              onClick={() => onMultiplier(k.v)}
              className={`rounded-lg px-3 py-1.5 text-[13px] font-bold ${multiplier === k.v ? "bg-text text-night" : "text-muted"}`}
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
    <div className="rounded-xl bg-night/60 px-3 py-2.5">
      <p className="text-[11px] font-bold text-muted">{label}</p>
      <p className={`num mt-0.5 leading-none ${big ? "text-[24px]" : "text-[20px]"}`}>{value}</p>
    </div>
  );
}
