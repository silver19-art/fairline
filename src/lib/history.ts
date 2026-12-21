import "server-only";
import { cacheLife } from "next/cache";

export type Point = { t: number; p: number };
export type Range = "1d" | "1w" | "1m";

const SPAN: Record<Range, number> = { "1d": 86400, "1w": 7 * 86400, "1m": 30 * 86400 };

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : null;
};

/** Price history for one outcome, 0–1 prices, oldest first. Cached a few minutes. */
export async function getHistory(key: string, range: Range): Promise<Point[]> {
  "use cache";
  cacheLife("minutes");
  const end = Math.floor(Date.now() / 1000);
  const start = end - SPAN[range];

  if (key.startsWith("polymarket:")) {
    const token = key.slice("polymarket:".length);
    const fidelity = range === "1d" ? 10 : range === "1w" ? 60 : 240; // minutes per point
    const res = await fetch(
      `https://clob.polymarket.com/prices-history?market=${encodeURIComponent(token)}&startTs=${start}&endTs=${end}&fidelity=${fidelity}`,
      { signal: AbortSignal.timeout(12000) },
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { history?: { t: number; p: number }[] };
    return (json.history ?? []).filter((x) => Number.isFinite(x.p)).map((x) => ({ t: x.t, p: x.p }));
  }

  if (key.startsWith("kalshi:")) {
    const [series, ticker] = key.slice("kalshi:".length).split("|");
    if (!series || !ticker) return [];
    // Kalshi allows 1, 60 or 1440-minute bars: hourly for a day or week, daily for a month.
    const period = range === "1m" ? 1440 : 60;
    const res = await fetch(
      `https://api.elections.kalshi.com/trade-api/v2/series/${encodeURIComponent(series)}/markets/${encodeURIComponent(ticker)}/candlesticks?start_ts=${start}&end_ts=${end}&period_interval=${period}`,
      { signal: AbortSignal.timeout(12000) },
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { candlesticks?: Record<string, unknown>[] };
    const out: Point[] = [];
    for (const c of json.candlesticks ?? []) {
      const price = (c.price ?? {}) as Record<string, unknown>;
      const bid = (c.yes_bid ?? {}) as Record<string, unknown>;
      const ask = (c.yes_ask ?? {}) as Record<string, unknown>;
      const close = num(price.close_dollars);
      const b = num(bid.close_dollars ?? bid.close);
      const a = num(ask.close_dollars ?? ask.close);
      const mid = b !== null && a !== null && a > 0 ? (b + a) / 2 : null;
      const p = close ?? mid;
      const t = num(c.end_period_ts);
      if (p !== null && t !== null) out.push({ t, p: p > 1 ? p / 100 : p });
    }
    return out;
  }
  return [];
}
