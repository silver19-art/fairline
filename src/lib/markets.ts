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
  /** Key for /api/history: "kalshi:SERIES|TICKER" or "polymarket:TOKEN_ID" */
  historyKey: string | null;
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
  historyKey: string | null;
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

function kalshiOutcome(m: KMarket, series = ""): Outcome {
  const ticker = String(m.ticker ?? "");
  const ser = series || String(m.event_ticker ?? ticker).split("-")[0];
  return {
    historyKey: ticker ? `kalshi:${ser}|${ticker}` : null,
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
    outcomes: list.map((m) => kalshiOutcome(m, String(ev?.event?.series_ticker ?? ""))),
  };
}

type PMarket = Record<string, unknown>;

function polyOutcome(m: PMarket): Outcome {
  return polyOutcomes(m)[0];
}

/** One market can be Yes/No or two named sides (e.g. Knicks vs Cavaliers). Returns YES-style rows. */
function polyOutcomes(m: PMarket): Outcome[] {
  const names = jsonList(m.outcomes);
  const prices = jsonList(m.outcomePrices).map((p) => parseFloat(p));
  const bid = f(m.bestBid);
  const ask = f(m.bestAsk);
  const label = String(m.groupItemTitle || "");
  // Token ids are 77-digit numbers: read them as text so JSON number parsing can't round them.
  const tokens = String(m.clobTokenIds ?? "").match(/\d{20,}/g) ?? [];
  const key = (i: number) => (tokens[i] ? `polymarket:${tokens[i]}` : null);
  const isYesNo = names.length === 2 && names[0].toLowerCase() === "yes" && names[1].toLowerCase() === "no";
  const first: Outcome = {
    historyKey: key(0),
    id: `${String(m.slug ?? m.id ?? "")}-0`,
    name: isYesNo || names.length === 0 ? label || String(m.question || "Yes") : label ? `${label}: ${names[0]}` : names[0],
    yesBid: bid,
    yesAsk: ask,
    noAsk: bid !== null ? round3(1 - bid) : null,
    last: Number.isFinite(prices[0]) ? prices[0] : f(m.lastTradePrice),
    volume: f(m.volumeNum ?? m.volume),
  };
  if (isYesNo || names.length !== 2) return [first];
  const second: Outcome = {
    historyKey: key(1),
    id: `${String(m.slug ?? m.id ?? "")}-1`,
    name: label ? `${label}: ${names[1]}` : names[1],
    yesBid: ask !== null ? round3(1 - ask) : null,
    yesAsk: bid !== null ? round3(1 - bid) : null,
    noAsk: ask,
    last: Number.isFinite(prices[1]) ? prices[1] : null,
    volume: first.volume,
  };
  return [first, second];
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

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
      outcomes: polyOutcomes(m),
    };
  }
  const ev = (await getJson(`${GAMMA}/events/slug/${encodeURIComponent(slug)}`)) as
    | (Record<string, unknown> & { markets?: PMarket[] })
    | null;
  if (!ev) return null;
  let markets = (ev.markets ?? []).filter((m) => !m.closed);
  if (sub) markets = markets.filter((m) => m.slug === sub).length ? markets.filter((m) => m.slug === sub) : markets;
  // Keep Polymarket's own order: the main market (moneyline, headline question) comes first.
  return {
    platform: "polymarket",
    title: String(ev.title ?? slug),
    url: `https://polymarket.com/event/${slug}`,
    closes: (ev.endDate as string) ?? (markets[0]?.endDate as string) ?? null,
    rules: String(ev.description ?? markets[0]?.description ?? ""),
    outcomes: markets.flatMap(polyOutcomes).slice(0, 12),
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
  const now = Math.floor(Date.now() / 1000);
  const window = `mve_filter=exclude&limit=1000&min_close_ts=${now}&max_close_ts=${now + 7 * 86400}`;
  // Some status + timestamp filter combinations are rejected; fall back to timestamps alone.
  const data = ((await getJson(`${KALSHI}/markets?status=open&${window}`).catch(() => null)) ??
    (await getJson(`${KALSHI}/markets?${window}`))) as { markets?: KMarket[] } | null;
  const rows: ScanRow[] = [];
  for (const m of data?.markets ?? []) {
    const price = f(m.last_price_dollars);
    const prev = f(m.previous_price_dollars);
    const bid = f(m.yes_bid_dollars);
    const ask = f(m.yes_ask_dollars);
    const vol = f(m.volume_24h_fp);
    if (!vol || ["finalized", "determined", "settled", "closed"].includes(String(m.status))) continue;
    const ticker = String(m.ticker ?? "");
    const event = String(m.event_ticker ?? "");
    const series = event.split("-")[0];
    rows.push({
      historyKey: ticker ? `kalshi:${series}|${ticker}` : null,
      platform: "kalshi",
      title: String(m.title || event),
      outcome: String(m.yes_sub_title ?? ""),
      url: `https://kalshi.com/markets/${series.toLowerCase()}/${event.toLowerCase()}`,
      category: scanCategory(categoryFromTicker(ticker)),
      price,
      move: price !== null && prev !== null && prev > 0 ? price - prev : null,
      spread: bid !== null && ask !== null && ask > 0 ? ask - bid : null,
      volume24h: vol,
      closes: (m.close_time as string) ?? null,
    });
  }
  return rows.sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0)).slice(0, 150);
}

export async function scanPolymarket(): Promise<ScanRow[]> {
  "use cache";
  cacheLife("minutes");
  const data = (await getJson(
    `${GAMMA}/markets?active=true&closed=false&order=volume24hr&ascending=false&limit=150`,
  )) as PMarket[] | null;
  const now = Date.now();
  return (data ?? [])
    .filter((m) => !m.endDate || new Date(String(m.endDate)).getTime() > now)
    .map((m) => {
    const o = polyOutcome(m);
    const events = (m.events as { slug?: string; title?: string }[] | undefined) ?? [];
    const evSlug = events[0]?.slug;
    return {
      historyKey: o.historyKey,
      platform: "polymarket" as const,
      title: String(events[0]?.title ?? m.question ?? ""),
      outcome: o.name === String(m.question ?? "") ? "" : o.name,
      url: evSlug ? `https://polymarket.com/event/${evSlug}` : `https://polymarket.com/market/${String(m.slug ?? "")}`,
      category: polyCategory(`${String(events[0]?.title ?? "")} ${String(m.question ?? "")} ${String(m.slug ?? "")}`),
      price: o.last,
      move: f(m.oneDayPriceChange),
      spread: f(m.spread),
      volume24h: f(m.volume24hr),
      closes: (m.endDate as string) ?? null,
    };
  });
}

const SPORTS = new Set(["Football", "Basketball", "Baseball", "Hockey", "Soccer", "Other sports"]);
const scanCategory = (c: string) => (SPORTS.has(c) ? "Sports" : c);

function polyCategory(text: string): string {
  const t = text.toLowerCase();
  if (/\bnfl\b|nfl-|\bnba\b|nba-|nhl-|mlb-|cfb-|cbb-|epl|uefa|la liga|serie a|fc\b| vs\.? |champion|super bowl|world cup/.test(t)) return "Sports";
  if (/bitcoin|btc|ethereum|eth\b|solana|crypto|token|satoshi/.test(t)) return "Crypto";
  if (/fed\b|fed decision|cpi|inflation|rates?\b|gdp|recession|jobs|unemployment/.test(t)) return "Economics";
  if (/president|election|nominee|senate|house|governor|mayor|prime minister|trump|parliament/.test(t)) return "Politics";
  if (/ceasefire|invade|war|iran|russia|ukraine|china|israel|taiwan|regime/.test(t)) return "World";
  if (/valorant|dota|counter-strike|cs2|league of legends|lol:|esports/.test(t)) return "Esports";
  if (/movie|box office|album|grammy|oscar|tweets|spotify|netflix/.test(t)) return "Culture";
  if (/nvidia|openai|apple|tesla|ai\b|ceo|ipo|stock|s&p|nasdaq/.test(t)) return "Companies";
  return "Other";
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
