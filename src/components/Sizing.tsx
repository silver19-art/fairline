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

export function Sizing({ fairYes, yesAsk, noAsk, bankroll, onBankroll, multiplier, onMultiplier }: Props) {
  const s = size(fairYes, yesAsk, noAsk, bankroll, multiplier);
  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <label className="text-[14px] font-semibold">
          Bankroll
          <span className="mt-1 flex items-center border border-ink/40 focus-within:border-ink">
            <span className="pl-2.5 text-muted">$</span>
            <input
              type="number"
              min={0}
              inputMode="decimal"
              value={bankroll || ""}
              onChange={(e) => onBankroll(Math.max(0, Number(e.target.value) || 0))}
              className="w-28 bg-transparent px-1.5 py-2 font-normal outline-none"
            />
          </span>
        </label>
        <label className="text-[14px] font-semibold">
          Kelly size
          <select
            value={multiplier}
            onChange={(e) => onMultiplier(Number(e.target.value))}
            className="mt-1 block border border-ink/40 bg-paper px-2 py-2 font-normal outline-none focus:border-ink"
          >
            <option value={0.25}>Quarter Kelly</option>
            <option value={0.5}>Half Kelly</option>
            <option value={1}>Full Kelly</option>
          </select>
        </label>
      </div>

      {s ? (
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-5">
          <Stat label="Side with the edge" value={`${s.side.toUpperCase()} at ${cents(s.price)}`} tone={s.side} />
          <Stat label="Edge" value={`${(s.edge * 100).toFixed(1)} pts`} />
          <Stat label="Expected return" value={`${s.ev >= 0 ? "+" : ""}${pct(s.ev, 1)}`} />
          <Stat
            label={`Stake at ${multiplier === 1 ? "full" : multiplier === 0.5 ? "half" : "quarter"} Kelly`}
            value={`${usd(s.stake)}`}
            sub={`${s.contracts} contracts, ${pct(s.fullKelly * multiplier, 1)} of bankroll`}
          />
        </dl>
      ) : (
        <p className="mt-5 border-t border-line pt-5 text-[15px] text-muted">
          No edge at these prices. Your number sits between the YES ask ({cents(yesAsk)}) and what YES pays after
          buying NO ({cents(1 - noAsk)}), so either side costs more than you think it&apos;s worth.
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd
        className={`wide mt-0.5 text-[22px] font-[750] leading-tight ${tone === "yes" ? "text-yes" : tone === "no" ? "text-no" : ""}`}
      >
        {value}
      </dd>
      {sub && <dd className="mt-0.5 text-[13px] text-muted">{sub}</dd>}
    </div>
  );
}
