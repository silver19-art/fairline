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
    if (sort === "move") list = list.filter((r) => r.move !== null).sort((a, b) => Math.abs(b.move!) - Math.abs(a.move!));
    if (sort === "volume") list = [...list].sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0));
    if (sort === "spread") list = list.filter((r) => r.spread !== null && r.spread > 0).sort((a, b) => b.spread! - a.spread!);
    if (sort === "closing")
      list = list
        .filter((r) => r.closes && new Date(r.closes).getTime() > now)
        .sort((a, b) => new Date(a.closes!).getTime() - new Date(b.closes!).getTime());
    return list.slice(0, 60);
  }, [rows, platform, category, sort, now]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 lg:py-14">
      <h1 className="wide text-[2.4rem] font-[850] leading-none tracking-[-0.035em]">Scanner</h1>
      <p className="mt-3 max-w-[64ch] text-[17px] leading-relaxed text-muted">
        The day&apos;s most traded markets on Kalshi and Polymarket. A big move or a wide spread is a reason to look,
        not a reason to bet. Click any market to check it against your own number.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-b-2 border-ink pb-4">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Sort">
          {SORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={sort === s.id}
              onClick={() => setSort(s.id)}
              className={`px-3 py-1.5 text-[14px] font-semibold ${sort === s.id ? "bg-ink text-paper" : "bg-wash hover:bg-line"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <label className="text-[14px] font-semibold">
          <span className="sr-only">Exchange</span>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as typeof platform)}
            className="border border-ink/40 bg-paper px-2 py-1.5 font-normal"
          >
            <option value="all">Both exchanges</option>
            <option value="kalshi">Kalshi</option>
            <option value="polymarket">Polymarket</option>
          </select>
        </label>
        <label className="text-[14px] font-semibold">
          <span className="sr-only">Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="border border-ink/40 bg-paper px-2 py-1.5 font-normal">
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All categories" : c}
              </option>
            ))}
          </select>
        </label>
      </div>

      {failed.length > 0 && !loading && (
        <p className="mt-4 text-[15px] text-no">{failed.join(" and ")} didn&apos;t respond. Refresh in a minute.</p>
      )}
      {loading && <p className="mt-6 text-[15px] text-muted">Loading markets…</p>}
      {!loading && shown.length === 0 && failed.length === 0 && (
        <p className="mt-6 text-[15px] text-muted">Nothing matches those filters. Try another category.</p>
      )}

      {shown.length > 0 && (
        <table className="mt-2 w-full border-collapse text-left text-[15px]">
          <thead>
            <tr className="border-b border-line text-[13px] text-muted">
              <th className="py-2.5 font-medium">Market</th>
              <th className="py-2.5 text-right font-medium">Price</th>
              <th className="py-2.5 text-right font-medium">24h move</th>
              <th className="hidden py-2.5 text-right font-medium md:table-cell">Spread</th>
              <th className="hidden py-2.5 text-right font-medium sm:table-cell">24h volume</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={`${r.url}-${r.outcome}-${i}`} className="border-b border-line align-top hover:bg-wash">
                <td className="py-3 pr-4">
                  <a href={`/check?url=${encodeURIComponent(r.url)}`} className="font-semibold hover:underline hover:underline-offset-4">
                    {r.title}
                  </a>
                  <span className="mt-0.5 block text-[13px] text-muted">
                    {[r.outcome, r.platform === "kalshi" ? "Kalshi" : "Polymarket", r.category].filter(Boolean).join(", ")}
                    {r.closes ? `, closes ${new Date(r.closes).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}
                  </span>
                </td>
                <td className="py-3 text-right font-semibold">{r.price !== null ? cents(r.price) : "–"}</td>
                <td
                  className={`py-3 text-right font-semibold ${r.move === null || Math.round(r.move * 100) === 0 ? "text-muted" : r.move > 0 ? "text-yes" : "text-no"}`}
                >
                  {r.move === null ? "–" : `${r.move > 0 ? "+" : r.move < 0 ? "−" : ""}${Math.abs(Math.round(r.move * 100))}¢`}
                </td>
                <td className="hidden py-3 text-right md:table-cell">{r.spread !== null ? cents(r.spread) : "–"}</td>
                <td className="hidden py-3 text-right sm:table-cell">{money(r.volume24h)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
