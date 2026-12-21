"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ScanRow } from "@/lib/markets";
import { LazySpark } from "./LazySpark";
import { PriceChart } from "./PriceChart";
import { Tape, type TapeItem } from "./Tape";

const CATS = ["Trending", "Sports", "Crypto", "Economics", "Politics", "World", "Culture", "Companies", "Weather"];
const SORTS = [
  { id: "volume", label: "Most traded" },
  { id: "move", label: "Biggest move" },
  { id: "closing", label: "Closing soon" },
] as const;

const money = (n: number | null) =>
  n === null ? "–" : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`;

function closesIn(iso: string | null, now: number) {
  if (!iso || !now) return "";
  const h = (new Date(iso).getTime() - now) / 3.6e6;
  if (h < 0) return "";
  if (h < 1) return "closes in <1h";
  if (h < 48) return `closes in ${Math.round(h)}h`;
  return `closes ${new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

export function MarketsHome() {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const [rows, setRows] = useState<ScanRow[] | null>(null);
  const [cat, setCat] = useState("Trending");
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>("volume");
  const [now, setNow] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch("/api/scan")
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        setRows(j.rows ?? []);
        setNow(new Date().getTime());
      })
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, []);

  const live = useMemo(
    () =>
      (rows ?? []).filter(
        (r) => r.price !== null && r.price > 0.02 && r.price < 0.98 && (!r.closes || !now || new Date(r.closes).getTime() > now),
      ),
    [rows, now],
  );

  const list = useMemo(() => {
    let l = live;
    if (q) l = l.filter((r) => `${r.title} ${r.outcome}`.toLowerCase().includes(q));
    else if (cat !== "Trending") l = l.filter((r) => r.category === cat);
    if (sort === "volume") l = [...l].sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0));
    if (sort === "move")
      l = l.filter((r) => r.move !== null && (r.volume24h ?? 0) >= 1000).sort((a, b) => Math.abs(b.move!) - Math.abs(a.move!));
    if (sort === "closing")
      l = l.filter((r) => r.closes).sort((a, b) => new Date(a.closes!).getTime() - new Date(b.closes!).getTime());
    // One row per market page, so a 40-outcome event doesn't flood the list.
    const seen = new Set<string>();
    return l.filter((r) => (seen.has(r.url) ? false : (seen.add(r.url), true))).slice(0, 40);
  }, [live, q, cat, sort]);

  const movers = useMemo(
    () =>
      live
        .filter((r) => r.move !== null && (r.volume24h ?? 0) >= 5000)
        .sort((a, b) => Math.abs(b.move!) - Math.abs(a.move!))
        .slice(0, 5),
    [live],
  );

  const tape: TapeItem[] = useMemo(
    () =>
      live
        .filter((r) => r.move !== null && Math.round(r.move * 100) !== 0 && (r.volume24h ?? 0) >= 1000)
        .sort((a, b) => Math.abs(b.move!) - Math.abs(a.move!))
        .slice(0, 16)
        .map((r) => ({ title: r.title, outcome: r.outcome, price: r.price, move: r.move, url: r.url })),
    [live],
  );
  const feature = useMemo(() => [...live].sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0))[0], [live]);

  return (
    <>
      <Tape items={tape} />
      {!q && (
        <section className="mx-auto grid max-w-7xl gap-6 px-4 pt-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-12">
          <div>
            <h1 className="punch-i text-[3.4rem] uppercase sm:text-[4.6rem]">
              Bet the line,
              <span className="block text-yes">not the vibe.</span>
            </h1>
            <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-muted">
              Every price is a probability. Tap a market, set your own number, and Fairline shows your edge and how much to bet.
            </p>
          </div>
          <div className="rounded-3xl bg-card p-5">
            {feature ? (
              <>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[12px] font-black text-yes">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-yes opacity-60 motion-reduce:animate-none" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-yes" />
                    </span>
                    Most traded right now
                  </span>
                  <span className="text-[12px] font-bold text-muted">{feature.platform === "kalshi" ? "Kalshi" : "Polymarket"}</span>
                </div>
                <h2 className="text-[19px] font-black leading-snug">{feature.title}</h2>
                <div className="mt-3">
                  <PriceChart historyKey={feature.historyKey} name={feature.outcome || "Yes"} current={feature.price ?? 0.5} />
                </div>
                <Link
                  href={`/check?url=${encodeURIComponent(feature.url)}`}
                  className="mt-4 flex items-center justify-center rounded-full bg-yes py-3.5 text-[16px] font-black text-night transition-transform active:scale-[0.98]"
                >
                  Set your line on this market
                </Link>
              </>
            ) : (
              <div className="space-y-3">
                <div className="h-5 w-40 animate-pulse rounded bg-raise" />
                <div className="h-14 w-32 animate-pulse rounded bg-raise" />
                <div className="h-[220px] animate-pulse rounded-2xl bg-raise" />
              </div>
            )}
          </div>
        </section>
      )}
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        {q ? (
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="punch-i text-[2.2rem] uppercase">Results for “{params.get("q")}”</h1>
            <Link href="/" className="text-[14px] font-semibold text-muted hover:text-text">
              Clear
            </Link>
          </div>
        ) : (
          <>
          <h2 className="punch-i mb-4 text-[2.4rem] uppercase">Live board</h2>
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4" role="tablist" aria-label="Categories">
            {CATS.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={cat === c}
                type="button"
                onClick={() => setCat(c)}
                className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-black ${cat === c ? "bg-yes text-night" : "bg-card text-muted hover:text-text"}`}
              >
                {c}
              </button>
            ))}
          </div>
          </>
        )}

        <div className="mt-4 flex items-center justify-between border-b border-edge pb-2 text-[13px] text-muted">
          <span>{rows ? `${list.length} markets, Kalshi + Polymarket` : "Loading live prices…"}</span>
          <label className="flex items-center gap-2">
            <span className="sr-only">Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="rounded-full bg-card px-3 py-1.5 text-[13px] font-bold text-text outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ul>
          {rows === null &&
            Array.from({ length: 10 }).map((_, i) => (
              <li key={i} className="flex items-center gap-4 border-b border-edge py-4">
                <div className="h-4 flex-1 animate-pulse rounded bg-card" />
                <div className="h-6 w-16 animate-pulse rounded bg-card" />
              </li>
            ))}
          {list.map((r) => {
            const mv = r.move !== null ? Math.round(r.move * 100) : 0;
            return (
              <li key={`${r.url}-${r.outcome}`} className="border-b border-edge">
                <Link
                  href={`/check?url=${encodeURIComponent(r.url)}`}
                  className="-mx-3 grid grid-cols-[1fr_auto] items-center gap-x-4 rounded-2xl px-3 py-3.5 transition-colors hover:bg-card sm:grid-cols-[1fr_96px_72px_72px]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-bold">{r.title}</span>
                    <span className="mt-0.5 flex min-w-0 items-center gap-2 text-[13px] text-muted">
                      <span className="shrink-0 rounded bg-raise px-1.5 py-0.5 text-[10px] font-black text-muted">
                        {r.platform === "kalshi" ? "KALSHI" : "POLY"}
                      </span>
                      <span className="truncate font-semibold">{[r.outcome, closesIn(r.closes, now)].filter(Boolean).join(", ")}</span>
                    </span>
                  </span>
                  <span className="hidden sm:block">
                    <LazySpark historyKey={r.historyKey} />
                  </span>
                  <span className="num text-right text-[24px] leading-none">{r.price !== null ? `${Math.round(r.price * 100)}¢` : "–"}</span>
                  <span className="hidden text-right sm:block">
                    <span
                      className={`inline-block min-w-[56px] rounded-full px-2 py-1 text-center text-[13px] font-black tabular-nums ${
                        mv > 0 ? "bg-yes/15 text-yes" : mv < 0 ? "bg-no/15 text-no" : "bg-card text-muted"
                      }`}
                    >
                      {mv > 0 ? "▲ " : mv < 0 ? "▼ " : ""}
                      {Math.abs(mv)}¢
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {rows && list.length === 0 && (
          <p className="py-10 text-center text-[15px] text-muted">
            {q ? "No live markets match that. Try another word, or paste the market's link in the search bar." : "Nothing open in this category right now."}
          </p>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-[72px] lg:self-start">
        <section className="rounded-3xl bg-card p-5">
          <h2 className="punch-i text-[1.7rem] uppercase">Biggest movers today</h2>
          <ul className="mt-2">
            {movers.map((r) => (
              <li key={`${r.url}-${r.outcome}`}>
                <Link
                  href={`/check?url=${encodeURIComponent(r.url)}`}
                  className="flex items-center justify-between gap-3 border-b border-edge/70 py-2.5 last:border-0 hover:text-text"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{r.outcome || r.title}</span>
                    <span className="block truncate text-[12px] text-muted">{r.title}</span>
                  </span>
                  <span className={`shrink-0 text-[14px] font-bold tabular-nums ${r.move! > 0 ? "text-yes" : "text-no"}`}>
                    {r.move! > 0 ? "▲ " : "▼ "}
                    {Math.abs(Math.round(r.move! * 100))}¢
                  </span>
                </Link>
              </li>
            ))}
            {rows && movers.length === 0 && <li className="py-2 text-[13px] text-muted">Quiet day so far.</li>}
          </ul>
        </section>

        <section className="rounded-3xl bg-card p-5">
          <h2 className="punch-i text-[1.7rem] uppercase">How it works</h2>
          <ol className="mt-2 space-y-2 text-[14px] leading-relaxed text-muted">
            <li>
              <span className="font-black text-yes">1.</span> Open any market. The price is the market&apos;s odds:
              62¢ means 62%.
            </li>
            <li>
              <span className="font-black text-yes">2.</span> Set your own line. If you say 70%, that&apos;s an
              8-point edge.
            </li>
            <li>
              <span className="font-black text-yes">3.</span> Fairline sizes the bet with the Kelly formula.
            </li>
          </ol>
        </section>

        <Link href="/report" className="block rounded-3xl bg-card p-5 hover:bg-card">
          <h2 className="punch-i text-[1.7rem] uppercase">Grade your past bets</h2>
          <p className="mt-1 text-[14px] leading-relaxed text-muted">
            Upload your Kalshi history or paste a Polymarket wallet to see your real return and where you leak money.
          </p>
        </Link>

        <p className="px-1 text-[12px] leading-relaxed text-muted">
          {money(live.reduce((s, r) => s + (r.volume24h ?? 0), 0))} traded today across the markets shown.
        </p>
      </aside>
    </div>
    </>
  );
}
