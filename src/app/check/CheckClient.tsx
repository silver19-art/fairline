"use client";

import { useEffect, useState } from "react";
import { AiNote } from "@/components/AiNote";
import { PickCard } from "@/components/PickCard";
import { PriceChart } from "@/components/PriceChart";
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
    <div className="mx-auto max-w-3xl px-4 py-8 lg:py-12">
      <h1 className="punch-i text-[3.2rem] uppercase sm:text-[4rem]">Check a market</h1>
      <form onSubmit={load} className="mt-5 flex gap-2 rounded-2xl bg-card p-2">
        <label htmlFor="url" className="sr-only">
          Market link
        </label>
        <input
          id="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a Kalshi or Polymarket link"
          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-[16px] font-semibold outline-none placeholder:text-muted/70"
        />
        <button
          type="submit"
          disabled={loading || !url.trim()}
          className="rounded-xl bg-yes px-6 py-3 font-black text-night transition-transform active:scale-[0.97] disabled:opacity-40"
        >
          {loading ? "…" : "Go"}
        </button>
      </form>
      {error && <p className="mt-3 rounded-xl bg-no/12 px-4 py-3 text-[15px] font-semibold text-no">{error}</p>}

      {!market && !error && (
        <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-muted">
          Open the market on Kalshi or Polymarket and copy the link from your browser or the share button. Pages with
          several outcomes work too: you&apos;ll pick one.
        </p>
      )}

      {market && o && (
        <div className="mt-8 space-y-6">
          <div>
            <p className="text-[13px] font-bold text-muted">
              {market.platform === "kalshi" ? "KALSHI" : "POLYMARKET"}
              {market.closes ? `, closes ${new Date(market.closes).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : ""}
            </p>
            <h2 className="punch mt-1 text-[2.2rem] uppercase">{market.title}</h2>
          </div>

          <div className="rounded-3xl bg-card p-5 sm:p-6">
            <PriceChart key={o.id} historyKey={o.historyKey} name={o.name} current={o.last ?? yesAsk} />
          </div>

          <div className={`grid gap-3 ${market.outcomes.length > 1 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1"}`}>
            {market.outcomes.map((x, i) => (
              <PickCard
                key={x.id}
                name={x.name}
                price={x.yesAsk ?? x.last}
                sub={x.yesBid !== null && x.yesAsk !== null ? `Bid ${cents(x.yesBid)} / Ask ${cents(x.yesAsk)}` : undefined}
                selected={i === pick}
                onSelect={() => choose(i)}
              />
            ))}
          </div>

          <div className="rounded-3xl bg-card p-4 sm:p-5">
            <p className="px-1 text-[13px] font-bold text-muted">Your line on {o.name}: drag to set it</p>
            <div className="mt-1 px-1">
              <Rail price={yesAsk} fair={fair} onChange={setFair} label={`Your chance of ${o.name}`} />
            </div>
            <div className="mt-5">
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

          <AiNote key={`${market.title}-${pick}-${fair}`} kind="market" data={aiData} label="Break down this market" />

          {market.rules && (
            <details className="rounded-2xl bg-card p-5 text-[15px]">
              <summary className="cursor-pointer font-black">How it resolves</summary>
              <p className="mt-3 max-w-[70ch] whitespace-pre-wrap leading-relaxed text-muted">{market.rules}</p>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
