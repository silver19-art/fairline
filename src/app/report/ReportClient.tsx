"use client";

import { useMemo, useState } from "react";
import { AiNote } from "@/components/AiNote";
import { pct, usd } from "@/lib/odds";
import { SAMPLE_KALSHI_CSV, buildReport, categoryFromTicker, parseKalshi, type Bet } from "@/lib/report";

type Source = "kalshi" | "polymarket";

export function ReportClient() {
  const [source, setSource] = useState<Source>("kalshi");
  const [bets, setBets] = useState<Bet[] | null>(null);
  const [from, setFrom] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [wallet, setWallet] = useState("");
  const [loading, setLoading] = useState(false);

  const report = useMemo(() => (bets && bets.length ? buildReport(bets) : null), [bets]);

  function loadCsv(text: string, label: string) {
    setError("");
    setNote("");
    try {
      const { bets: parsed, skipped } = parseKalshi(text);
      if (parsed.length === 0) throw new Error("No closed positions in that file.");
      setBets(parsed);
      setFrom(label);
      if (skipped) setNote(`${skipped} rows without a realized result were skipped.`);
    } catch (e) {
      setBets(null);
      setError(e instanceof Error ? e.message : "Couldn't read that file.");
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    loadCsv(await file.text(), file.name);
    e.target.value = "";
  }

  async function loadWallet(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNote("");
    setLoading(true);
    try {
      const res = await fetch(`/api/wallet?address=${encodeURIComponent(wallet.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Couldn't load that wallet.");
      const list: Bet[] = (json.bets as { title: string; outcome: string; avgPrice: number; bought: number; pnl: number; closedAt: string }[]).map(
        (b) => ({
          market: b.title,
          title: b.outcome ? `${b.title} (${b.outcome})` : b.title,
          category: categoryFromTicker(b.title),
          side: b.outcome.toLowerCase() === "no" ? "no" : "yes",
          entry: b.avgPrice,
          qty: b.bought,
          cost: b.avgPrice * b.bought,
          pnl: b.pnl,
          fees: 0,
          closedAt: b.closedAt,
        }),
      );
      if (list.length === 0) throw new Error("No closed positions found for that wallet.");
      setBets(list);
      setFrom(`${wallet.slice(0, 6)}…${wallet.slice(-4)}`);
    } catch (err) {
      setBets(null);
      setError(err instanceof Error ? err.message : "Couldn't load that wallet.");
    } finally {
      setLoading(false);
    }
  }

  const grade = report ? gradeFor(report.roi) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:py-12">
      <h1 className="punch-i text-[3.2rem] uppercase sm:text-[4rem]">Report card</h1>
      <p className="mt-2 max-w-[56ch] text-[16px] leading-relaxed text-muted">
        Find out what your bets really returned and whether your prices were right. A 20¢ bet should hit about one time
        in five. Do yours?
      </p>

      <div className="mt-6 rounded-3xl bg-card p-4 sm:p-5">
        <div className="flex gap-1 rounded-xl bg-night p-1" role="tablist" aria-label="Where your bets are">
          {(["kalshi", "polymarket"] as const).map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={source === s}
              type="button"
              onClick={() => setSource(s)}
              className={`flex-1 rounded-lg py-2 text-[14px] font-black ${source === s ? "bg-text text-night" : "text-muted"}`}
            >
              {s === "kalshi" ? "Kalshi" : "Polymarket"}
            </button>
          ))}
        </div>

        {source === "kalshi" ? (
          <div className="mt-4">
            <p className="text-[15px] leading-relaxed text-muted">
              On Kalshi, open Account, then Taxes, and download the transactions CSV. Upload it here. It never leaves your
              browser.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="cursor-pointer rounded-full bg-yes px-6 py-3 font-black text-night transition-transform active:scale-[0.98]">
                Upload CSV
                <input type="file" accept=".csv,text/csv" onChange={onFile} className="sr-only" />
              </label>
              <button
                type="button"
                onClick={() => loadCsv(SAMPLE_KALSHI_CSV, "sample history")}
                className="rounded-full bg-raise px-6 py-3 font-black hover:bg-edge"
              >
                Try sample bets
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={loadWallet} className="mt-4">
            <label htmlFor="wallet" className="text-[15px] leading-relaxed text-muted">
              Paste your Polymarket wallet address (on your profile, starts with 0x). Polymarket history is public, so no
              login needed.
            </label>
            <div className="mt-3 flex gap-2 rounded-2xl bg-night p-2">
              <input
                id="wallet"
                value={wallet}
                onChange={(e) => setWallet(e.target.value)}
                placeholder="0x…"
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-semibold outline-none placeholder:text-muted/70"
              />
              <button type="submit" disabled={loading || !wallet.trim()} className="rounded-xl bg-yes px-5 py-2.5 font-black text-night disabled:opacity-40">
                {loading ? "…" : "Grade"}
              </button>
            </div>
          </form>
        )}
        {error && <p className="mt-3 rounded-xl bg-no/12 px-4 py-3 text-[15px] font-semibold text-no">{error}</p>}
      </div>

      {report && grade && (
        <div className="mt-8 space-y-4">
          <div className="relative overflow-hidden rounded-3xl bg-card p-5 sm:p-7">
            <div aria-hidden className={`pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full blur-[80px] ${grade.glow}`} />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <p className="text-[13px] font-bold text-muted">
                  {report.count} closed bets from {from}
                  {note ? `. ${note}` : ""}
                </p>
                <p className={`num mt-3 text-[3.4rem] leading-none sm:text-[4.2rem] ${report.pnl >= 0 ? "text-yes" : "text-no"}`}>
                  {report.pnl >= 0 ? "+" : ""}
                  {usd(report.pnl)}
                </p>
                <p className="mt-2 text-[15px] font-bold text-muted">profit after fees</p>
              </div>
              <div className={`grid h-24 w-24 shrink-0 place-items-center rounded-2xl sm:h-28 sm:w-28 ${grade.bg}`}>
                <span className="punch-i text-[4.2rem] text-night sm:text-[5rem]">{grade.letter}</span>
              </div>
            </div>
            <div className="relative mt-6 grid grid-cols-3 gap-2">
              <Stat label="Return" value={`${report.roi >= 0 ? "+" : ""}${pct(report.roi, 1)}`} tone={report.roi >= 0 ? "yes" : "no"} />
              <Stat label="Win rate" value={pct(report.winRate)} />
              <Stat label="Fees" value={usd(report.fees)} />
            </div>
          </div>

          {report.leaks.length > 0 && (
            <section className="rounded-3xl bg-card p-5 sm:p-6">
              <h2 className="punch-i text-[2rem] uppercase text-no">Leaks</h2>
              <ul className="mt-3 space-y-2">
                {report.leaks.map((l) => (
                  <li key={l} className="rounded-xl bg-no/10 px-4 py-3 text-[15px] font-semibold leading-relaxed">
                    {l}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-3xl bg-card p-5 sm:p-6">
            <h2 className="punch-i text-[2rem] uppercase">Were your prices right?</h2>
            <p className="mt-1 text-[14px] text-muted">
              The white tick is how often each price range should win. The bar is how often yours did.
            </p>
            <div className="mt-5 space-y-3">
              {report.buckets.map((b) => (
                <div key={b.label} className="grid grid-cols-[4.5rem_1fr_5.5rem] items-center gap-3 text-[14px]">
                  <span className="font-black">{b.label}</span>
                  {b.n ? (
                    <div className="relative h-4 rounded-full bg-raise">
                      <div
                        className={`absolute inset-y-0 left-0 rounded-full ${b.won >= b.implied ? "bg-yes" : "bg-no"}`}
                        style={{ width: `${Math.max(b.won * 100, 2)}%` }}
                      />
                      <div className="absolute -inset-y-1.5 w-1 -translate-x-1/2 rounded-full bg-text" style={{ left: `${b.implied * 100}%` }} />
                    </div>
                  ) : (
                    <div className="h-4 rounded-full border border-dashed border-edge" />
                  )}
                  <span className="text-right font-bold text-muted">
                    {b.n ? `${Math.round(b.won * 100)}% of ${b.n}` : "none"}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <Breakdown title="By category" rows={report.byCategory.map((c) => ({ name: c.category, n: c.n, pnl: c.pnl, roi: c.roi }))} />
            <Breakdown title="YES vs NO" rows={report.bySide.map((s) => ({ name: s.side.toUpperCase(), n: s.n, pnl: s.pnl, roi: s.roi }))} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <BetList title="Best hits" bets={report.best} />
            <BetList title="Worst misses" bets={report.worst} />
          </div>

          <AiNote
            key={from}
            kind="report"
            label="Coach me on this"
            data={JSON.stringify({
              count: report.count,
              pnl: report.pnl,
              roi: report.roi,
              winRate: report.winRate,
              fees: report.fees,
              buckets: report.buckets.map(({ label, n, won, implied, pnl }) => ({ label, n, won, implied, pnl })),
              byCategory: report.byCategory,
              bySide: report.bySide,
              leaks: report.leaks,
            })}
          />
        </div>
      )}
    </div>
  );
}

function gradeFor(roi: number) {
  if (roi >= 0.1) return { letter: "A", bg: "bg-yes", glow: "bg-yes/30" };
  if (roi >= 0) return { letter: "B", bg: "bg-yes", glow: "bg-yes/20" };
  if (roi >= -0.1) return { letter: "C", bg: "bg-gold", glow: "bg-gold/20" };
  if (roi >= -0.25) return { letter: "D", bg: "bg-no", glow: "bg-no/25" };
  return { letter: "F", bg: "bg-no", glow: "bg-no/30" };
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "yes" | "no" }) {
  return (
    <div className="rounded-xl bg-night/60 px-3 py-3">
      <p className="text-[11px] font-bold text-muted">{label}</p>
      <p className={`num mt-1 text-[22px] leading-none ${tone === "yes" ? "text-yes" : tone === "no" ? "text-no" : ""}`}>{value}</p>
    </div>
  );
}

function Breakdown({ title, rows }: { title: string; rows: { name: string; n: number; pnl: number; roi: number }[] }) {
  return (
    <section className="rounded-3xl bg-card p-5 sm:p-6">
      <h2 className="punch-i text-[1.7rem] uppercase">{title}</h2>
      <ul className="mt-3 space-y-2">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center justify-between gap-3 rounded-xl bg-night/60 px-4 py-3">
            <span>
              <span className="font-black">{r.name}</span>
              <span className="ml-2 text-[13px] font-semibold text-muted">{r.n} bets</span>
            </span>
            <span className="text-right">
              <span className={`num block text-[18px] leading-none ${r.pnl >= 0 ? "text-yes" : "text-no"}`}>
                {r.pnl >= 0 ? "+" : ""}
                {usd(r.pnl)}
              </span>
              <span className="text-[12px] font-bold text-muted">{pct(r.roi, 0)} return</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BetList({ title, bets }: { title: string; bets: Bet[] }) {
  return (
    <section className="rounded-3xl bg-card p-5 sm:p-6">
      <h2 className="punch-i text-[1.7rem] uppercase">{title}</h2>
      {bets.length === 0 ? (
        <p className="mt-3 text-[15px] text-muted">None yet.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {bets.map((b, i) => (
            <li key={`${b.market}-${i}`} className="flex items-center justify-between gap-3 rounded-xl bg-night/60 px-4 py-3">
              <span className="min-w-0">
                <span className={`font-black ${b.side === "no" ? "text-no" : "text-yes"}`}>
                  {b.side.toUpperCase()} {Math.round(b.entry * 100)}¢
                </span>
                <span className="block truncate text-[12px] font-semibold text-muted">{b.title}</span>
              </span>
              <span className={`num shrink-0 text-[18px] ${b.pnl >= 0 ? "text-yes" : "text-no"}`}>
                {b.pnl >= 0 ? "+" : ""}
                {usd(b.pnl)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
