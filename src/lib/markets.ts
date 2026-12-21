import "server-only";
import { cacheLife } from "next/cache";
import { categoryFromTicker } from "./report";

const KALSHI = "https://api.elections.kalshi.com/trade-api/v2";
const GAMMA = "https://gamma-api.polymarket.com";
const DATA = "https://data-api.polymarket.com";

export type Outcome = {
  id: string;
  name: string;
  yesBid: number | null;
  yesAsk: number | null;
  noAsk: number | null;
  last: number | null;
  volume: number | null;
};

export type Market = {
  platform: "kalshi" | "polymarket";
  title: string;
  url: string;
  closes: string | null;
  rules: string;
  outcomes: Outcome[];
};

export type ScanRow = {
  platform: "kalshi" | "polymarket";
  title: string;
  outcome: string;
  url: string;
  category: string;
  price: number | null;
  move: number | null;
  spread: number | null;
  volume24h: number | null;
  closes: string | null;
};

const f = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : null;
};
const jsonList = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.map(String);
  try {
    const p = JSON.parse(String(v ?? "[]"));
    return Array.isArray(p) ? p.map(String) : [];
  } catch {
    return [];
  }
};

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Upstream ${res.status}`);
  return res.json();
}

export function parseMarketUrl(raw: string): { platform: "kalshi" | "polymarket"; id: string; sub?: string } | null {
  let u: URL;
  try {
    u = new URL(raw.trim().startsWith("http") ? raw.trim() : `https://${raw.trim()}`);
  } catch {
    return null;
  }
  const parts = u.pathname.split("/").filter(Boolean);
  if (/(^|\.)kalshi\.com$/.test(u.hostname)) {
    const last = parts[parts.length - 1];
    return last ? { platform: "kalshi", id: last.toUpperCase() } : null;
  }
  if (/(^|\.)polymarket\.com$/.test(u.hostname)) {
    const i = parts.indexOf("event");
    if (i >= 0 && parts[i + 1]) return { platform: "polymarket", id: parts[i + 1], sub: parts[i + 2] };
    const m = parts.indexOf("market");
    if (m >= 0 && parts[m + 1]) return { platform: "polymarket", id: parts[m + 1], sub: "__market__" };
  }
  return null;
}

type KMarket = Record<string, unknown>;

function kalshiOutcome(m: KMarket): Outcome {
  return {
    id: String(m.ticker ?? ""),
    name: String(m.yes_sub_title || m.title || m.ticker || "Yes"),
    yesBid: f(m.yes_bid_dollars),
    yesAsk: f(m.yes_ask_dollars),
    noAsk: f(m.no_ask_dollars),
    last: f(m.last_price_dollars),
    volume: f(m.volume_fp),
  };
}

async function kalshiMarket(id: string): Promise<Market | null> {
  // The URL's last segment is either a market ticker or an event ticker.
  const one = (await getJson(`${KALSHI}/markets/${encodeURIComponent(id)}`)) as { market?: KMarket } | null;
  let eventTicker = id;
  let markets: KMarket[] = [];
  if (one?.market) {
    markets = [one.market];
    eventTicker = String(one.market.event_ticker ?? id);
  }
  const ev = (await getJson(`${KALSHI}/events/${encodeURIComponent(eventTicker)}?with_nested_markets=true`)) as {
    event?: Record<string, unknown> & { markets?: KMarket[] };
    markets?: KMarket[];
  } | null;
  if (!ev?.event && markets.length === 0) return null;
  if (markets.length === 0) markets = ev?.event?.markets ?? ev?.markets ?? [];
  const live = markets.filter((m) => !["finalized", "determined", "settled"].includes(String(m.status)));
  const list = (live.length ? live : markets)
    .sort((a, b) => (f(b.last_price_dollars) ?? 0) - (f(a.last_price_dollars) ?? 0))
    .slice(0, 12);
  const first = list[0] ?? {};
  return {
    platform: "kalshi",
    title: String(ev?.event?.title ?? first.title ?? id),
    url: `https://kalshi.com/markets/${String(ev?.event?.series_ticker ?? "").toLowerCase()}/${eventTicker.toLowerCase()}`,
    closes: (first.close_time as string) ?? null,
    rules: String(first.rules_primary ?? ""),
    outcomes: list.map(kalshiOutcome),
  };
}

type PMarket = Record<string, unknown>;

function polyOutcome(m: PMarket): Outcome {
  const prices = jsonList(m.outcomePrices).map((p) => parseFloat(p));
  const bid = f(m.bestBid);
  return {
    id: String(m.slug ?? m.id ?? ""),
    name: String(m.groupItemTitle || m.question || "Yes"),
    yesBid: bid,
    yesAsk: f(m.bestAsk),
    noAsk: bid !== null ? Math.round((1 - bid) * 1000) / 1000 : null,
    last: Number.isFinite(prices[0]) ? prices[0] : f(m.lastTradePrice),
    volume: f(m.volumeNum ?? m.volume),
  };
}

async function polymarketMarket(slug: string, sub?: string): Promise<Market | null> {
  if (sub === "__market__") {
    const m = (await getJson(`${GAMMA}/markets/slug/${encodeURIComponent(slug)}`)) as PMarket | null;
    if (!m) return null;
    return {
      platform: "polymarket",
      title: String(m.question ?? slug),
      url: `https://polymarket.com/market/${slug}`,
      closes: (m.endDate as string) ?? null,
      rules: String(m.description ?? ""),
      outcomes: [polyOutcome(m)],
    };
  }
  const ev = (await getJson(`${GAMMA}/events/slug/${encodeURIComponent(slug)}`)) as
    | (Record<string, unknown> & { markets?: PMarket[] })
    | null;
  if (!ev) return null;
  let markets = (ev.markets ?? []).filter((m) => !m.closed);
  if (sub) markets = markets.filter((m) => m.slug === sub).length ? markets.filter((m) => m.slug === sub) : markets;
  markets = markets.sort((a, b) => (polyOutcome(b).last ?? 0) - (polyOutcome(a).last ?? 0)).slice(0, 12);
  return {
    platform: "polymarket",
    title: String(ev.title ?? slug),
    url: `https://polymarket.com/event/${slug}`,
    closes: (ev.endDate as string) ?? (markets[0]?.endDate as string) ?? null,
    rules: String(ev.description ?? markets[0]?.description ?? ""),
    outcomes: markets.map(polyOutcome),
  };
}

export async function getMarket(url: string): Promise<Market | null> {
  const parsed = parseMarketUrl(url);
  if (!parsed) return null;
  return parsed.platform === "kalshi" ? kalshiMarket(parsed.id) : polymarketMarket(parsed.id, parsed.sub);
}

// ---- Scanner (cached a few minutes; slimmed before caching) ----

export async function scanKalshi(): Promise<ScanRow[]> {
  "use cache";
  cacheLife("minutes");
  const data = (await getJson(`${KALSHI}/events?status=open&with_nested_markets=true&limit=200`)) as {
    events?: (Record<string, unknown> & { markets?: KMarket[] })[];
  } | null;
  const rows: ScanRow[] = [];
  for (const ev of data?.events ?? []) {
    for (const m of ev.markets ?? []) {
      const price = f(m.last_price_dollars);
      const prev = f(m.previous_price_dollars);
      const bid = f(m.yes_bid_dollars);
      const ask = f(m.yes_ask_dollars);
      const vol = f(m.volume_24h_fp);
      if (!vol) continue;
      rows.push({
        platform: "kalshi",
        title: String(ev.title ?? m.ticker),
        outcome: String(m.yes_sub_title ?? ""),
        url: `https://kalshi.com/markets/${String(ev.series_ticker ?? "").toLowerCase()}/${String(ev.event_ticker ?? "").toLowerCase()}`,
        category: String(ev.category || categoryFromTicker(String(m.ticker ?? ""))),
        price,
        move: price !== null && prev !== null && prev > 0 ? price - prev : null,
        spread: bid !== null && ask !== null && ask > 0 ? ask - bid : null,
        volume24h: vol,
        closes: (m.close_time as string) ?? null,
      });
    }
  }
  return rows.sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0)).slice(0, 150);
}

export async function scanPolymarket(): Promise<ScanRow[]> {
  "use cache";
  cacheLife("minutes");
  const data = (await getJson(
    `${GAMMA}/markets?active=true&closed=false&order=volume24hr&ascending=false&limit=150`,
  )) as PMarket[] | null;
  return (data ?? []).map((m) => {
    const o = polyOutcome(m);
    const events = (m.events as { slug?: string; title?: string }[] | undefined) ?? [];
    const evSlug = events[0]?.slug;
    return {
      platform: "polymarket" as const,
      title: String(events[0]?.title ?? m.question ?? ""),
      outcome: String(m.groupItemTitle ?? ""),
      url: evSlug ? `https://polymarket.com/event/${evSlug}` : `https://polymarket.com/market/${String(m.slug ?? "")}`,
      category: String(m.category ?? "Other"),
      price: o.last,
      move: f(m.oneDayPriceChange),
      spread: f(m.spread),
      volume24h: f(m.volume24hr),
      closes: (m.endDate as string) ?? null,
    };
  });
}

// ---- Polymarket wallet history (public data) ----

export type WalletBet = {
  title: string;
  outcome: string;
  avgPrice: number;
  bought: number;
  pnl: number;
  closedAt: string;
};

export async function polymarketClosed(wallet: string): Promise<WalletBet[]> {
  const data = (await getJson(
    `${DATA}/closed-positions?user=${encodeURIComponent(wallet)}&limit=500&sortBy=TIMESTAMP&sortDirection=DESC`,
  )) as Record<string, unknown>[] | { data?: Record<string, unknown>[] } | null;
  const list = Array.isArray(data) ? data : (data?.data ?? []);
  return list
    .map((p) => ({
      title: String(p.title ?? p.slug ?? ""),
      outcome: String(p.outcome ?? ""),
      avgPrice: f(p.avgPrice) ?? NaN,
      bought: f(p.totalBought) ?? f(p.size) ?? NaN,
      pnl: f(p.realizedPnl) ?? f(p.cashPnl) ?? NaN,
      closedAt: p.timestamp ? new Date(Number(p.timestamp) * 1000).toISOString() : String(p.endDate ?? ""),
    }))
    .filter((b) => Number.isFinite(b.avgPrice) && Number.isFinite(b.bought) && Number.isFinite(b.pnl));
}
