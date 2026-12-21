"use client";

import { useEffect, useMemo, useState } from "react";
import type { ScanRow } from "@/lib/markets";
import { cents } from "@/lib/odds";

type Sort = "move" | "spread" | "volume" | "closing";

const SORTS: { id: Sort; label: string }[] = [
  { id: "move", label: "Biggest move today" },
  { id: "volume", label: "Most traded" },
  { id: "spread", label: "Widest spread" },
  { id: "closing", label: "Closing soonest" },
];

const money = (n: number | null) =>
  n === null ? "–" : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`;

export function ScanClient() {
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<Sort>("move");
  const [platform, setPlatform] = useState<"all" | "kalshi" | "polymarket">("all");
  const [category, setCategory] = useState("All");
  const [now, setNow] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch("/api/scan")
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        setRows(j.rows ?? []);
        setFailed(j.failed ?? []);
        setNow(new Date().getTime());
      })
      .catch(() => alive && setFailed(["Kalshi", "Polymarket"]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const categories = useMemo(() => ["All", ...Array.from(new Set(rows.map((r) => r.category))).sort()], [rows]);

  const shown = useMemo(() => {
    let list = rows.filter((r) => (platform === "all" || r.platform === platform) && (category === "All" || r.category === category));
    // Markets at 0–2¢ or 98–100¢ are effectively decided; keep them out of movers and spreads.
    const live = (r: ScanRow) => r.price !== null && r.price > 0.02 && r.price < 0.98;
    if (sort === "move") list = list.filter((r) => r.move !== null && live(r) && (r.volume24h ?? 0) >= 1000).sort((a, b) => Math.abs(b.move!) - Math.abs(a.move!));
    if (sort === "volume") list = [...list].sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0));
    if (sort === "spread") list = list.filter((r) => r.spread !== null && r.spread > 0 && live(r)).sort((a, b) => b.spread! - a.spread!);
    if (sort === "closing")
      list = list
        .filter((r) => r.closes && new Date(r.closes).getTime() > now)
        .sort((a, b) => new Date(a.closes!).getTime() - new Date(b.closes!).getTime());
    return list.slice(0, 60);
  }, [rows, platform, category, sort, now]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:py-12">
      <h1 className="punch-i text-[3.2rem] uppercase sm:text-[4rem]">Scanner</h1>
      <p className="mt-2 max-w-[60ch] text-[16px] leading-relaxed text-muted">
        Today&apos;s hottest markets on Kalshi and Polymarket. A big move is a reason to look, not a reason to bet. Tap
        one to set your line.
      </p>

      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Sort">
        {SORTS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={sort === s.id}
            onClick={() => setSort(s.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-black ${sort === s.id ? "bg-yes text-night" : "bg-card text-muted hover:text-text"}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <select
          aria-label="Exchange"
          value={platform}
          onChange={(e) => setPlatform(e.target.value as typeof platform)}
          className="rounded-xl bg-card px-3 py-2 text-[14px] font-bold text-text outline-none"
        >
          <option value="all">Both exchanges</option>
          <option value="kalshi">Kalshi</option>
          <option value="polymarket">Polymarket</option>
        </select>
        <select
          aria-label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl bg-card px-3 py-2 text-[14px] font-bold text-text outline-none"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === "All" ? "All categories" : c}
            </option>
          ))}
        </select>
      </div>

      {failed.length > 0 && !loading && (
        <p className="mt-4 rounded-xl bg-no/12 px-4 py-3 text-[15px] font-semibold text-no">
          {failed.join(" and ")} didn&apos;t respond. Refresh in a minute.
        </p>
      )}
      {loading && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[150px] animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}
      {!loading && shown.length === 0 && failed.length === 0 && (
        <p className="mt-6 text-[15px] text-muted">Nothing matches those filters. Try another category.</p>
      )}

      {shown.length > 0 && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((r, i) => (
            <a
              key={`${r.url}-${r.outcome}-${i}`}
              href={`/check?url=${encodeURIComponent(r.url)}`}
              className="flex flex-col justify-between rounded-2xl bg-card p-4 transition-colors hover:bg-raise"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-black">
                  <span className="text-muted">{r.platform === "kalshi" ? "KALSHI" : "POLYMARKET"}</span>
                  <span className="rounded-full bg-raise px-2 py-0.5 text-muted">{r.category}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-[16px] font-bold leading-snug">{r.title}</p>
                {r.outcome && <p className="mt-0.5 truncate text-[13px] font-semibold text-muted">{r.outcome}</p>}
              </div>
              <div className="mt-4 flex items-end justify-between gap-2">
                <span className="num text-[34px] leading-none">{r.price !== null ? cents(r.price) : "–"}</span>
                <span className="text-right">
                  {r.move !== null && Math.round(r.move * 100) !== 0 && (
                    <span className={`block text-[15px] font-black ${r.move > 0 ? "text-yes" : "text-no"}`}>
                      {r.move > 0 ? "▲" : "▼"} {Math.abs(Math.round(r.move * 100))}¢
                    </span>
                  )}
                  <span className="text-[12px] font-bold text-muted">
                    {money(r.volume24h)} today
                    {r.spread !== null ? `, ${Math.round(r.spread * 100)}¢ spread` : ""}
                  </span>
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
