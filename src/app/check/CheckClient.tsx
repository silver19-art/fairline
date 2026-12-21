"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AiNote } from "@/components/AiNote";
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
    <div className="mx-auto max-w-7xl px-4 py-6">
      {!market && (
        <div className="mx-auto max-w-xl py-10">
          <h1 className="punch-i text-[2.8rem] uppercase">Open a market</h1>
          <p className="mt-1 text-[15px] text-muted">
            Paste a Kalshi or Polymarket link, or pick one from the{" "}
            <Link href="/" className="font-semibold text-text underline underline-offset-4">
              markets list
            </Link>
            .
          </p>
          <form onSubmit={load} className="mt-4 flex gap-2">
            <label htmlFor="url" className="sr-only">
              Market link
            </label>
            <input
              id="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://kalshi.com/markets/…"
              className="min-w-0 flex-1 rounded-lg border border-edge bg-card px-3 py-2.5 text-[15px] outline-none focus:border-muted"
            />
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="rounded-full bg-yes px-6 py-2.5 text-[15px] font-black text-night disabled:opacity-40"
            >
              {loading ? "Loading…" : "Open"}
            </button>
          </form>
          {loading && <div className="mt-8 h-[260px] animate-pulse rounded-xl bg-card" />}
          {error && <p className="mt-3 text-[14px] font-semibold text-no">{error}</p>}
        </div>
      )}

      {market && o && (
        <>
          <nav className="text-[13px] text-muted">
            <Link href="/" className="hover:text-text">
              Markets
            </Link>{" "}
            / {market.platform === "kalshi" ? "Kalshi" : "Polymarket"}
          </nav>
          <h1 className="mt-1 text-[28px] font-black leading-tight">{market.title}</h1>
          {market.closes && (
            <p className="mt-0.5 text-[14px] text-muted">
              Closes {new Date(market.closes).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          )}

          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="min-w-0">
              <PriceChart key={o.id} historyKey={o.historyKey} name={o.name} current={o.last ?? yesAsk} />

              {market.outcomes.length > 1 && (
                <section className="mt-8">
                  <h2 className="punch-i text-[1.7rem] uppercase">Outcomes</h2>
                  <ul className="mt-2 border-t border-edge">
                    {market.outcomes.map((x, i) => (
                      <li key={x.id} className="border-b border-edge">
                        <button
                          type="button"
                          onClick={() => choose(i)}
                          aria-pressed={i === pick}
                          className={`-mx-2 grid w-[calc(100%+1rem)] grid-cols-[1fr_auto_auto] items-center gap-4 rounded-md px-2 py-3 text-left ${
                            i === pick ? "bg-card" : "hover:bg-card/60"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span className={`h-2 w-2 shrink-0 rounded-full ${i === pick ? "bg-yes" : "bg-edge"}`} />
                            <span className="truncate text-[15px] font-semibold">{x.name}</span>
                          </span>
                          <span className="hidden text-[13px] tabular-nums text-muted sm:block">
                            {x.yesBid !== null && x.yesAsk !== null ? `${cents(x.yesBid)} bid / ${cents(x.yesAsk)} ask` : ""}
                          </span>
                          <span className="num text-[20px]">{x.last !== null ? cents(x.last) : "–"}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {market.rules && (
                <section className="mt-8">
                  <h2 className="punch-i text-[1.7rem] uppercase">Rules</h2>
                  <p className="mt-2 max-w-[70ch] whitespace-pre-wrap text-[14px] leading-relaxed text-muted">{market.rules}</p>
                </section>
              )}
            </div>

            <aside className="space-y-4 lg:sticky lg:top-[72px] lg:self-start">
              <section className="rounded-2xl bg-card p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="punch-i text-[1.7rem] uppercase">Your line</h2>
                  <span className="truncate text-[13px] text-muted">{o.name}</span>
                </div>
                <p className="mt-1 text-[13px] text-muted">
                  YES {cents(yesAsk)}, NO {cents(noAsk)}. Drag to where you put the real chance.
                </p>
                <div className="mt-3">
                  <Rail price={yesAsk} fair={fair} onChange={setFair} label={`Your chance of ${o.name}`} />
                </div>
                <div className="mt-4">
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
              </section>
              <AiNote key={`${market.title}-${pick}-${fair}`} kind="market" data={aiData} label="Explain this market" />
              <a
                href={market.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-full bg-yes px-4 py-3.5 text-center text-[15px] font-black text-night transition-transform active:scale-[0.98]"
              >
                Open on {market.platform === "kalshi" ? "Kalshi" : "Polymarket"}
              </a>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
