"use client";

import { useState } from "react";
import { PickCard } from "./PickCard";
import { Rail } from "./Rail";
import { Sizing } from "./Sizing";

// Illustrative numbers, not a live market.
const SIDES = [
  { name: "Ravens", yesAsk: 0.62, noAsk: 0.4, line: 0.7 },
  { name: "Steelers", yesAsk: 0.4, noAsk: 0.62, line: 0.3 },
];

export function HeroDemo() {
  const [pick, setPick] = useState(0);
  const [fair, setFair] = useState(SIDES[0].line);
  const [bankroll, setBankroll] = useState(500);
  const [mult, setMult] = useState(0.5);
  const side = SIDES[pick];

  return (
    <div className="rounded-3xl bg-card p-4 shadow-[0_30px_80px_-30px_rgba(139,92,246,0.45)] sm:p-5">
      <div className="flex items-center justify-between px-1">
        <span className="text-[13px] font-bold text-muted">Ravens @ Steelers, Sunday 1:00</span>
        <span className="rounded-full bg-brand/20 px-2.5 py-0.5 text-[11px] font-black text-brand">EXAMPLE</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {SIDES.map((s, i) => (
          <PickCard
            key={s.name}
            name={s.name}
            price={s.yesAsk}
            sub="to win"
            selected={pick === i}
            onSelect={() => {
              setPick(i);
              setFair(s.line);
            }}
          />
        ))}
      </div>
      <div className="mt-5 px-1">
        <p className="text-[13px] font-bold text-muted">Drag to set your line on the {side.name}</p>
        <div className="mt-1">
          <Rail price={side.yesAsk} fair={fair} onChange={setFair} label={`Your chance the ${side.name} win`} />
        </div>
      </div>
      <div className="mt-5">
        <Sizing
          fairYes={fair}
          yesAsk={side.yesAsk}
          noAsk={side.noAsk}
          bankroll={bankroll}
          onBankroll={setBankroll}
          multiplier={mult}
          onMultiplier={setMult}
        />
      </div>
    </div>
  );
}
