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

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 lg:py-14">
      <h1 className="wide text-[2.4rem] font-[850] leading-none tracking-[-0.035em]">Report card</h1>
      <p className="mt-3 max-w-[62ch] text-[17px] leading-relaxed text-muted">
        See what your bets actually returned and whether your prices were right. A 20¢ contract should win about one
        time in five; this shows whether yours do.
      </p>

      <div className="mt-8 flex gap-1" role="tablist" aria-label="Where your bets are">
        {(["kalshi", "polymarket"] as const).map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={source === s}
            type="button"
            onClick={() => setSource(s)}
            className={`px-4 py-2 text-[15px] font-semibold ${source === s ? "bg-ink text-paper" : "bg-wash hover:bg-line"}`}
          >
            {s === "kalshi" ? "Kalshi" : "Polymarket"}
          </button>
        ))}
      </div>

      <div className="border-2 border-ink p-5 sm:p-6">
        {source === "kalshi" ? (
          <div>
            <p className="text-[15px] leading-relaxed">
              On Kalshi, go to Account, then Taxes, and download the transactions CSV for a year. Upload it here. The
              file stays in your browser.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <label className="cursor-pointer bg-ink px-5 py-2.5 font-semibold text-paper hover:bg-ink/85">
                Upload CSV
                <input type="file" accept=".csv,text/csv" onChange={onFile} className="sr-only" />
              </label>
              <button
                type="button"
                onClick={() => loadCsv(SAMPLE_KALSHI_CSV, "sample history")}
                className="text-[15px] font-semibold underline underline-offset-4"
              >
                Try it with sample bets
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={loadWallet}>
            <label htmlFor="wallet" className="text-[15px] leading-relaxed">
              Paste your Polymarket wallet address. It&apos;s on your profile page and starts with 0x. Polymarket
              history is public, so no login is needed.
            </label>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                id="wallet"
                value={wallet}
                onChange={(e) => setWallet(e.target.value)}
                placeholder="0x…"
                className="flex-1 border border-ink/40 px-3 py-2.5 outline-none focus:border-ink"
              />
              <button type="submit" disabled={loading || !wallet.trim()} className="bg-ink px-5 py-2.5 font-semibold text-paper disabled:opacity-40">
                {loading ? "Loading…" : "Grade wallet"}
              </button>
            </div>
          </form>
        )}
        {error && <p className="mt-3 text-[15px] text-no">{error}</p>}
      </div>

      {report && (
        <div className="mt-12 space-y-12">
          <div>
            <p className="text-[13px] text-muted">
              {report.count} closed bets from {from}
              {note ? `. ${note}` : ""}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-6 border-y-2 border-ink py-6 sm:grid-cols-4">
              <Big label="Profit after fees" value={usd(report.pnl)} tone={report.pnl >= 0 ? "yes" : "no"} />
              <Big label="Return on money staked" value={`${report.roi >= 0 ? "+" : ""}${pct(report.roi, 1)}`} tone={report.roi >= 0 ? "yes" : "no"} />
              <Big label="Bets won" value={pct(report.winRate)} sub={`Average price paid ${Math.round(report.avgEntry * 100)}¢`} />
              <Big label="Fees paid" value={usd(report.fees)} sub={`On ${usd(report.staked)} staked`} />
            </dl>
          </div>

          <section>
            <h2 className="wide text-[1.45rem] font-[800] tracking-[-0.02em]">Were your prices right?</h2>
            <p className="mt-1 max-w-[62ch] text-[15px] text-muted">
              For each price range: how often the price said you&apos;d win (black tick) against how often you did (bar).
              A bar short of the tick means those bets were overpriced for you.
            </p>
            <div className="mt-5 space-y-4">
              {report.buckets.map((b) => (
                <div key={b.label} className="grid grid-cols-[5.5rem_1fr_6.5rem] items-center gap-3 text-[14px] sm:grid-cols-[6rem_1fr_9rem]">
                  <span className="font-semibold">{b.label}</span>
                  {b.n ? (
                    <div className="relative h-5 bg-wash">
                      <div
                        className={`absolute inset-y-0 left-0 ${b.won >= b.implied ? "bg-yes" : "bg-no"}`}
                        style={{ width: `${b.won * 100}%` }}
                      />
                      <div className="absolute -inset-y-1 w-[3px] -translate-x-1/2 bg-ink" style={{ left: `${b.implied * 100}%` }} />
                    </div>
                  ) : (
                    <div className="h-5 border border-dashed border-line" />
                  )}
                  <span className="text-right text-muted">
                    {b.n ? `won ${Math.round(b.won * 100)}% of ${b.n}` : "no bets"}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {report.leaks.length > 0 && (
            <section>
              <h2 className="wide text-[1.45rem] font-[800] tracking-[-0.02em]">Where you&apos;re losing money</h2>
              <ul className="mt-3 max-w-[70ch] space-y-2 text-[16px] leading-relaxed">
                {report.leaks.map((l) => (
                  <li key={l} className="border-l-[3px] border-no pl-3">
                    {l}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid gap-12 md:grid-cols-2">
            <Table
              title="By category"
              head={["Category", "Bets", "Profit", "Return"]}
              rows={report.byCategory.map((c) => [c.category, String(c.n), usd(c.pnl), pct(c.roi, 0)])}
              tones={report.byCategory.map((c) => c.pnl)}
            />
            <Table
              title="YES vs NO"
              head={["Side", "Bets", "Profit", "Return"]}
              rows={report.bySide.map((s) => [s.side.toUpperCase(), String(s.n), usd(s.pnl), pct(s.roi, 0)])}
              tones={report.bySide.map((s) => s.pnl)}
            />
          </div>

          <div className="grid gap-12 md:grid-cols-2">
            <BetList title="Best bets" bets={report.best} />
            <BetList title="Worst bets" bets={report.worst} />
          </div>

          <section>
            <h2 className="wide mb-3 text-[1.45rem] font-[800] tracking-[-0.02em]">Coach&apos;s read</h2>
            <AiNote
              key={from}
              kind="report"
              label="Read my report card"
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
          </section>
        </div>
      )}
    </div>
  );
}

function Big({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "yes" | "no" }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={`wide mt-1 text-[1.9rem] font-[800] leading-none tracking-[-0.02em] ${tone === "yes" ? "text-yes" : tone === "no" ? "text-no" : ""}`}>
        {value}
      </dd>
      {sub && <dd className="mt-1 text-[13px] text-muted">{sub}</dd>}
    </div>
  );
}

function Table({ title, head, rows, tones }: { title: string; head: string[]; rows: string[][]; tones: number[] }) {
  return (
    <section>
      <h2 className="wide text-[1.45rem] font-[800] tracking-[-0.02em]">{title}</h2>
      <table className="mt-3 w-full border-collapse text-left text-[15px]">
        <thead>
          <tr className="border-b-2 border-ink text-[13px] text-muted">
            {head.map((h, i) => (
              <th key={h} className={`py-2 font-medium ${i ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={r[0]} className="border-b border-line">
              {r.map((c, i) => (
                <td
                  key={i}
                  className={`py-2.5 ${i ? "text-right" : "font-semibold"} ${i >= 2 ? (tones[ri] >= 0 ? "text-yes" : "text-no") : ""}`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function BetList({ title, bets }: { title: string; bets: Bet[] }) {
  return (
    <section>
      <h2 className="wide text-[1.45rem] font-[800] tracking-[-0.02em]">{title}</h2>
      {bets.length === 0 ? (
        <p className="mt-3 text-[15px] text-muted">None yet.</p>
      ) : (
        <ul className="mt-3">
          {bets.map((b, i) => (
            <li key={`${b.market}-${i}`} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 text-[15px]">
              <span className="min-w-0 truncate">
                <span className="font-semibold">{b.side.toUpperCase()}</span> at {Math.round(b.entry * 100)}¢{" "}
                <span className="text-muted">{b.title}</span>
              </span>
              <span className={`shrink-0 font-semibold ${b.pnl >= 0 ? "text-yes" : "text-no"}`}>{usd(b.pnl)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
