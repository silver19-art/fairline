"use client";

import { useEffect, useState } from "react";
import { AiNote } from "@/components/AiNote";
import { Rail } from "@/components/Rail";
import { Sizing } from "@/components/Sizing";
import type { Market, Outcome } from "@/lib/markets";
import { cents } from "@/lib/odds";

const mid = (o: Outcome) => {
  if (o.yesBid !== null && o.yesAsk !== null && o.yesAsk > 0) return (o.yesBid + o.yesAsk) / 2;
  return o.last ?? 0.5;
};
const clamp = (v: number) => Math.min(0.99, Math.max(0.01, v));

export function CheckClient() {
  const [url, setUrl] = useState("");
  const [market, setMarket] = useState<Market | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pick, setPick] = useState(0);
  const [fair, setFair] = useState(0.5);
  const [bankroll, setBankroll] = useState(500);
  const [mult, setMult] = useState(0.5);

  async function load(e: React.FormEvent) {
    e.preventDefault();
    await fetchMarket(url);
  }

  async function fetchMarket(target: string) {
    setError("");
    setLoading(true);
    setMarket(null);
    try {
      const res = await fetch(`/api/market?url=${encodeURIComponent(target)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Couldn't load that market.");
      setMarket(json.market);
      setPick(0);
      setFair(clamp(Math.round(mid(json.market.outcomes[0]) * 100) / 100));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load that market.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("url");
    if (fromLink) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill from a scanner link after hydration
      setUrl(fromLink);
      void fetchMarket(fromLink);
    }
  }, []);

  function choose(i: number) {
    if (!market) return;
    setPick(i);
    setFair(clamp(Math.round(mid(market.outcomes[i]) * 100) / 100));
  }

  const o = market?.outcomes[pick];
  const yesAsk = o?.yesAsk ?? o?.last ?? 0.5;
  const noAsk = o?.noAsk ?? (o?.yesBid !== null && o?.yesBid !== undefined ? 1 - o.yesBid : 1 - yesAsk);

  const aiData = market
    ? JSON.stringify({
        platform: market.platform,
        title: market.title,
        closes: market.closes,
        rules: market.rules.slice(0, 1500),
        outcomes: market.outcomes.map((x) => ({ name: x.name, yesBid: x.yesBid, yesAsk: x.yesAsk, last: x.last })),
        selectedOutcome: o?.name,
        userFairProbability: fair,
      })
    : "";

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 lg:py-14">
      <h1 className="wide text-[2.4rem] font-[850] leading-none tracking-[-0.035em]">Check a market</h1>
      <form onSubmit={load} className="mt-6 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="url" className="sr-only">
          Market link
        </label>
        <input
          id="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a kalshi.com or polymarket.com link"
          className="flex-1 border-2 border-ink px-3 py-3 text-[16px] outline-none placeholder:text-muted/70"
        />
        <button type="submit" disabled={loading || !url.trim()} className="bg-ink px-6 py-3 font-semibold text-paper disabled:opacity-40">
          {loading ? "Loading…" : "Check"}
        </button>
      </form>
      {error && <p className="mt-3 text-[15px] text-no">{error}</p>}

      {!market && !error && (
        <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-muted">
          Open the market on Kalshi or Polymarket and copy the address from your browser. Event pages with several
          outcomes work too; you&apos;ll pick one.
        </p>
      )}

      {market && o && (
        <div className="mt-10 space-y-10">
          <div>
            <p className="text-[13px] text-muted">
              {market.platform === "kalshi" ? "Kalshi" : "Polymarket"}
              {market.closes ? `, closes ${new Date(market.closes).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : ""}
            </p>
            <h2 className="wide mt-1 text-[1.7rem] font-[800] leading-tight tracking-[-0.02em]">{market.title}</h2>
          </div>

          {market.outcomes.length > 1 && (
            <div>
              <h3 className="text-[15px] font-[750]">Outcomes</h3>
              <table className="mt-2 w-full border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b-2 border-ink text-[13px] text-muted">
                    <th className="py-2 font-medium">Outcome</th>
                    <th className="py-2 text-right font-medium">Bid</th>
                    <th className="py-2 text-right font-medium">Ask</th>
                    <th className="hidden py-2 text-right font-medium sm:table-cell">Last</th>
                  </tr>
                </thead>
                <tbody>
                  {market.outcomes.map((x, i) => (
                    <tr
                      key={x.id}
                      onClick={() => choose(i)}
                      className={`cursor-pointer border-b border-line ${i === pick ? "bg-wash font-semibold" : "hover:bg-wash/60"}`}
                    >
                      <td className="py-2.5 pr-3">
                        <button type="button" onClick={() => choose(i)} className="text-left" aria-pressed={i === pick}>
                          {x.name}
                        </button>
                      </td>
                      <td className="py-2.5 text-right">{x.yesBid !== null ? cents(x.yesBid) : "–"}</td>
                      <td className="py-2.5 text-right">{x.yesAsk !== null ? cents(x.yesAsk) : "–"}</td>
                      <td className="hidden py-2.5 text-right sm:table-cell">{x.last !== null ? cents(x.last) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-2 border-ink p-5 sm:p-7">
            <p className="text-[13px] text-muted">
              YES ask {cents(yesAsk)}, NO ask {cents(noAsk)}
              {o.yesBid !== null && o.yesAsk !== null ? `, spread ${Math.round((o.yesAsk - o.yesBid) * 100)}¢` : ""}
            </p>
            <p className="wide mt-1 text-[19px] font-[750]">{o.name}</p>
            <p className="mt-4 text-[14px] text-muted">Where do you put the chance of YES? Drag the dot.</p>
            <div className="mt-2">
              <Rail price={yesAsk} fair={fair} onChange={setFair} />
            </div>
            <div className="mt-6">
              <Sizing
                fairYes={fair}
                yesAsk={yesAsk}
                noAsk={noAsk}
                bankroll={bankroll}
                onBankroll={setBankroll}
                multiplier={mult}
                onMultiplier={setMult}
              />
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-[15px] font-[750]">Plain-English read</h3>
            <AiNote key={`${market.title}-${pick}-${fair}`} kind="market" data={aiData} label="Explain this market" />
          </div>

          {market.rules && (
            <details className="text-[15px]">
              <summary className="cursor-pointer font-[750]">How it resolves</summary>
              <p className="mt-2 max-w-[70ch] whitespace-pre-wrap leading-relaxed text-muted">{market.rules}</p>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
