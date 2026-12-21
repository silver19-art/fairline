"use client";

import { useState } from "react";
import { Rail } from "./Rail";
import { Sizing } from "./Sizing";

// Illustrative numbers, not a live market.
const EXAMPLE = { question: "Will the home team win Sunday's game?", yesAsk: 0.62, noAsk: 0.4 };

export function HeroDemo() {
  const [fair, setFair] = useState(0.7);
  const [bankroll, setBankroll] = useState(500);
  const [mult, setMult] = useState(0.5);
  return (
    <div className="border-2 border-ink bg-paper p-5 sm:p-7">
      <p className="text-[13px] text-muted">Example market, YES {Math.round(EXAMPLE.yesAsk * 100)}¢ / NO {Math.round(EXAMPLE.noAsk * 100)}¢</p>
      <p className="wide mt-1 text-[19px] font-[750] leading-snug">{EXAMPLE.question}</p>
      <p className="mt-4 text-[14px] text-muted">Drag the dot to your own number.</p>
      <div className="mt-2">
        <Rail price={EXAMPLE.yesAsk} fair={fair} onChange={setFair} />
      </div>
      <div className="mt-6">
        <Sizing
          fairYes={fair}
          yesAsk={EXAMPLE.yesAsk}
          noAsk={EXAMPLE.noAsk}
          bankroll={bankroll}
          onBankroll={setBankroll}
          multiplier={mult}
          onMultiplier={setMult}
        />
      </div>
    </div>
  );
}
