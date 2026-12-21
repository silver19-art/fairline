import type { Market, ScanRow } from "./markets";

// Used only when FAIRLINE_FIXTURES=1 (local testing without network access).
export const FIXTURE_MARKET: Market = {
  platform: "kalshi",
  title: "Pro Football: Baltimore at Pittsburgh",
  url: "https://kalshi.com/markets/kxnflgame",
  closes: "2026-12-28T21:25:00Z",
  rules: "If Baltimore wins the game scheduled for Dec 28, 2026, the market resolves to Yes.",
  outcomes: [
    { id: "BAL", name: "Baltimore", yesBid: 0.6, yesAsk: 0.62, noAsk: 0.4, last: 0.61, volume: 812345, historyKey: "fixture:a" },
    { id: "PIT", name: "Pittsburgh", yesBid: 0.38, yesAsk: 0.4, noAsk: 0.62, last: 0.39, volume: 640212, historyKey: "fixture:b" },
  ],
};

export const FIXTURE_SCAN: ScanRow[] = [
  { platform: "kalshi", title: "Fed decision in January", outcome: "Hold", url: "https://kalshi.com/markets/kxfeddecision", category: "Economics", price: 0.83, move: 0.06, spread: 0.01, volume24h: 2400000, closes: "2027-01-28T19:00:00Z", historyKey: "fixture:c" },
  { platform: "polymarket", title: "Bitcoin above $100k on Dec 31?", outcome: "", url: "https://polymarket.com/event/btc-100k", category: "Crypto", price: 0.41, move: -0.09, spread: 0.02, volume24h: 980000, closes: "2026-12-31T23:59:00Z", historyKey: "fixture:d" },
  { platform: "kalshi", title: "Pro Football: Baltimore at Pittsburgh", outcome: "Baltimore", url: "https://kalshi.com/markets/kxnflgame", category: "Sports", price: 0.61, move: 0.03, spread: 0.02, volume24h: 812345, closes: "2026-12-28T21:25:00Z", historyKey: "fixture:a" },
  { platform: "kalshi", title: "Highest temperature in NYC today", outcome: "44° to 45°", url: "https://kalshi.com/markets/kxhighny", category: "Climate and Weather", price: 0.27, move: -0.12, spread: 0.05, volume24h: 151000, closes: "2026-12-22T04:59:00Z", historyKey: "fixture:e" },
];
