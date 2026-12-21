import { connection } from "next/server";
import { FIXTURE_SCAN } from "@/lib/fixtures";
import { getHistory } from "@/lib/history";
import { scanKalshi, scanPolymarket, type ScanRow } from "@/lib/markets";

/** Home page board: the busiest live markets right now, with 1-day sparklines. */
export async function GET() {
  await connection();
  let rows: ScanRow[];
  if (process.env.FAIRLINE_FIXTURES === "1") rows = FIXTURE_SCAN;
  else {
    const [k, p] = await Promise.allSettled([scanKalshi(), scanPolymarket()]);
    rows = [...(p.status === "fulfilled" ? p.value : []), ...(k.status === "fulfilled" ? k.value : [])];
  }
  const now = Date.now();
  const live = rows
    .filter((r) => r.price !== null && r.price > 0.05 && r.price < 0.95)
    .filter((r) => !r.closes || new Date(r.closes).getTime() > now)
    .sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0));
  // One card per event, mixing both exchanges.
  const seen = new Set<string>();
  const picks: ScanRow[] = [];
  for (const r of live) {
    if (seen.has(r.url)) continue;
    seen.add(r.url);
    picks.push(r);
    if (picks.length === 9) break;
  }
  const withSpark = await Promise.all(
    picks.map(async (r) => {
      if (!r.historyKey || r.historyKey.startsWith("fixture:")) return { ...r, spark: [] as number[] };
      const pts = await getHistory(r.historyKey, "1d").catch(() => []);
      return { ...r, spark: pts.map((x) => x.p) };
    }),
  );
  const tape = live
    .filter((r) => r.move !== null && Math.abs(r.move) >= 0.02 && (r.volume24h ?? 0) >= 1000)
    .sort((a, b) => Math.abs(b.move!) - Math.abs(a.move!))
    .slice(0, 16)
    .map(({ title, outcome, price, move, url }) => ({ title, outcome, price, move, url }));
  return Response.json({ board: withSpark, tape });
}
