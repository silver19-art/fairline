// Trade history parsing and the report card. Runs in the browser: files never leave it.

export type Bet = {
  market: string;
  title: string;
  category: string;
  side: "yes" | "no" | string;
  entry: number; // 0–1 price paid per contract
  qty: number;
  cost: number; // dollars staked
  pnl: number; // realized, after fees when known
  fees: number;
  closedAt: string;
};

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

const num = (v: string | undefined) => {
  const n = parseFloat((v ?? "").replace(/[$,]/g, ""));
  return Number.isFinite(n) ? n : NaN;
};

const CATEGORY_PREFIXES: [RegExp, string][] = [
  [/^KX(NFL|NCAAF)/, "Football"],
  [/^KX(NBA|WNBA|NCAAMB|NCAAB)/, "Basketball"],
  [/^KX(MLB)/, "Baseball"],
  [/^KX(NHL)/, "Hockey"],
  [/^KX(EPL|UCL|MLS|SOCCER|LALIGA|SERIEA|BUNDESLIGA)/, "Soccer"],
  [/^KX(PGA|GOLF|ATP|WTA|TENNIS|UFC|F1|NASCAR)/, "Other sports"],
  [/^(KX)?(FED|FOMC|CPI|GDP|PAYROLLS|U3|JOBLESS|RATE)/, "Economics"],
  [/^(KX)?(HIGH|LOW|RAIN|SNOW|TEMP)/, "Weather"],
  [/^(KX)?(BTC|ETH|SOL|XRP|DOGE)/, "Crypto"],
  [/^(KX)?(INX|NASDAQ|SPX|NDX)/, "Stocks"],
  [/^KX(EFL|SERIE|LIGUE|BUNDES|UCL|UEL|MLS)/, "Soccer"],
  [/^KX(RT|RTTV|BB|BILLBOARD|SPOTIFY|NETFLIX|OSCAR|GRAMMY|EMMY|BOXOFFICE)/, "Culture"],
  [/^(KX)?(PRES|SENATE|HOUSE|GOV|ELECTION|TRUMP|POTUS|MAYOR)/, "Politics"],
];

export function categoryFromTicker(ticker: string): string {
  const t = ticker.toUpperCase();
  for (const [re, name] of CATEGORY_PREFIXES) if (re.test(t)) return name;
  return "Other";
}

/** Kalshi tax-page transaction CSV (closed positions). */
export function parseKalshi(text: string): { bets: Bet[]; skipped: number } {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error("That file is empty.");
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => head.indexOf(name);
  const need = ["market_ticker", "side", "entry_price_dollars", "quantity_fp"];
  const missing = need.filter((n) => col(n) === -1);
  if (missing.length) {
    throw new Error(
      `This doesn't look like a Kalshi transaction export (missing ${missing.join(", ")}). Download it from Kalshi → Account → Taxes.`,
    );
  }
  const iPnlFees = col("realized_pnl_with_fees_dollars");
  const iPnl = col("realized_pnl_without_fees_dollars");
  const iOpenFee = col("open_fees_dollars");
  const iCloseFee = col("close_fees_dollars");
  const iClosed = col("close_timestamp");
  const bets: Bet[] = [];
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const ticker = (r[col("market_ticker")] ?? "").trim();
    const entry = num(r[col("entry_price_dollars")]);
    const qty = num(r[col("quantity_fp")]);
    const fees = (num(r[iOpenFee]) || 0) + (num(r[iCloseFee]) || 0);
    const withFees = iPnlFees >= 0 ? num(r[iPnlFees]) : NaN;
    const without = iPnl >= 0 ? num(r[iPnl]) : NaN;
    const pnl = Number.isFinite(withFees) ? withFees : without - fees;
    if (!ticker || !Number.isFinite(entry) || !Number.isFinite(qty) || !Number.isFinite(pnl)) {
      skipped++;
      continue;
    }
    bets.push({
      market: ticker,
      title: ticker,
      category: categoryFromTicker(ticker),
      side: (r[col("side")] ?? "").trim().toLowerCase(),
      entry,
      qty: Math.abs(qty),
      cost: entry * Math.abs(qty),
      pnl,
      fees,
      closedAt: iClosed >= 0 ? (r[iClosed] ?? "").trim() : "",
    });
  }
  return { bets, skipped };
}

export type Bucket = { label: string; lo: number; hi: number; n: number; won: number; implied: number; pnl: number };

export type Report = {
  count: number;
  staked: number;
  pnl: number;
  roi: number;
  winRate: number;
  fees: number;
  avgEntry: number;
  buckets: Bucket[];
  bySide: { side: string; n: number; pnl: number; roi: number }[];
  byCategory: { category: string; n: number; pnl: number; roi: number }[];
  best: Bet[];
  worst: Bet[];
  leaks: string[];
};

const BUCKETS: [number, number, string][] = [
  [0, 0.2, "1–19¢"],
  [0.2, 0.4, "20–39¢"],
  [0.4, 0.6, "40–59¢"],
  [0.6, 0.8, "60–79¢"],
  [0.8, 1.01, "80–99¢"],
];

function group<K extends string>(bets: Bet[], key: (b: Bet) => K) {
  const m = new Map<K, Bet[]>();
  for (const b of bets) m.set(key(b), [...(m.get(key(b)) ?? []), b]);
  return [...m.entries()].map(([k, list]) => {
    const staked = list.reduce((s, b) => s + b.cost, 0);
    const pnl = list.reduce((s, b) => s + b.pnl, 0);
    return { key: k, n: list.length, pnl, roi: staked ? pnl / staked : 0 };
  });
}

export function buildReport(bets: Bet[]): Report {
  const staked = bets.reduce((s, b) => s + b.cost, 0);
  const pnl = bets.reduce((s, b) => s + b.pnl, 0);
  const fees = bets.reduce((s, b) => s + b.fees, 0);
  const wins = bets.filter((b) => b.pnl > 0).length;

  const buckets: Bucket[] = BUCKETS.map(([lo, hi, label]) => {
    const list = bets.filter((b) => b.entry >= lo && b.entry < hi);
    return {
      label,
      lo,
      hi,
      n: list.length,
      won: list.length ? list.filter((b) => b.pnl > 0).length / list.length : 0,
      implied: list.length ? list.reduce((s, b) => s + b.entry, 0) / list.length : 0,
      pnl: list.reduce((s, b) => s + b.pnl, 0),
    };
  });

  const bySide = group(bets, (b) => b.side).map((g) => ({ side: g.key, n: g.n, pnl: g.pnl, roi: g.roi }));
  const byCategory = group(bets, (b) => b.category)
    .map((g) => ({ category: g.key, n: g.n, pnl: g.pnl, roi: g.roi }))
    .sort((a, b) => b.n - a.n);
  const sorted = [...bets].sort((a, b) => b.pnl - a.pnl);

  const leaks: string[] = [];
  const longshots = buckets[0];
  if (longshots.n >= 5 && longshots.won < longshots.implied) {
    leaks.push(
      `Longshots: you won ${Math.round(longshots.won * 100)}% of bets bought under 20¢, below the ${Math.round(longshots.implied * 100)}% their prices implied.`,
    );
  }
  for (const b of buckets) {
    if (b.n >= 8 && b.implied - b.won > 0.08 && b !== longshots) {
      leaks.push(
        `${b.label} bets won ${Math.round(b.won * 100)}% of the time against an average price of ${Math.round(b.implied * 100)}¢.`,
      );
    }
  }
  if (pnl > 0 && fees > pnl * 0.3) leaks.push(`Fees ate ${Math.round((fees / (pnl + fees)) * 100)}% of your gross profit.`);
  if (pnl <= 0 && fees > 0 && fees > Math.abs(pnl) * 0.3)
    leaks.push(`Fees added $${fees.toFixed(2)} to your losses. Fewer, larger positions cost less in fees.`);
  const worstCat = byCategory.filter((c) => c.n >= 5).sort((a, b) => a.roi - b.roi)[0];
  if (worstCat && worstCat.roi < -0.1) {
    leaks.push(`${worstCat.category} is your worst category: ${Math.round(worstCat.roi * 100)}% return over ${worstCat.n} bets.`);
  }

  return {
    count: bets.length,
    staked,
    pnl,
    roi: staked ? pnl / staked : 0,
    winRate: bets.length ? wins / bets.length : 0,
    fees,
    avgEntry: bets.length ? bets.reduce((s, b) => s + b.entry, 0) / bets.length : 0,
    buckets,
    bySide,
    byCategory,
    best: sorted.slice(0, 3).filter((b) => b.pnl > 0),
    worst: sorted.slice(-3).reverse().filter((b) => b.pnl < 0),
    leaks,
  };
}

export const SAMPLE_KALSHI_CSV = `type,quantity_fp,market_ticker,side,entry_price_dollars,exit_price_dollars,open_fees_dollars,close_fees_dollars,realized_pnl_without_fees_dollars,realized_pnl_with_fees_dollars,close_timestamp,open_timestamp
trade,10.00,KXNFLGAME-26DEC14BALPIT-BAL,yes,0.62,1.00,0.15,0.00,3.80,3.65,2026-12-14T21:30:00Z,2026-12-12T15:00:00Z
trade,25.00,KXNBAGAME-26DEC10LALBOS-LAL,yes,0.12,0.00,0.20,0.00,-3.00,-3.20,2026-12-10T03:00:00Z,2026-12-09T18:00:00Z
trade,20.00,KXNBAGAME-26DEC11NYKMIA-NYK,yes,0.15,0.00,0.20,0.00,-3.00,-3.20,2026-12-11T03:00:00Z,2026-12-10T18:00:00Z
trade,30.00,KXNBAGAME-26DEC12DENPHX-PHX,yes,0.10,0.00,0.20,0.00,-3.00,-3.20,2026-12-12T03:00:00Z,2026-12-11T18:00:00Z
trade,15.00,KXNBAGAME-26DEC13GSWSAC-SAC,yes,0.18,0.00,0.15,0.00,-2.70,-2.85,2026-12-13T03:00:00Z,2026-12-12T18:00:00Z
trade,40.00,KXNBAGAME-26DEC14MILCHI-CHI,yes,0.08,0.00,0.20,0.00,-3.20,-3.40,2026-12-14T03:00:00Z,2026-12-13T18:00:00Z
trade,10.00,KXFEDDECISION-26DEC-H0,yes,0.71,1.00,0.12,0.00,2.90,2.78,2026-12-10T19:00:00Z,2026-12-01T15:00:00Z
trade,12.00,KXCPI-26NOV-T0.3,no,0.55,1.00,0.13,0.00,5.40,5.27,2026-12-11T13:30:00Z,2026-12-05T15:00:00Z
trade,20.00,KXHIGHNY-26DEC08-B45,yes,0.34,0.00,0.16,0.00,-6.80,-6.96,2026-12-09T05:00:00Z,2026-12-08T12:00:00Z
trade,20.00,KXHIGHNY-26DEC09-B42,yes,0.41,1.00,0.17,0.00,11.80,11.63,2026-12-10T05:00:00Z,2026-12-09T12:00:00Z
trade,8.00,KXNFLGAME-26DEC07KCBUF-BUF,no,0.48,0.00,0.10,0.00,-3.84,-3.94,2026-12-07T21:30:00Z,2026-12-06T15:00:00Z
trade,10.00,KXBTCD-26DEC15-T100000,yes,0.52,0.00,0.12,0.00,-5.20,-5.32,2026-12-15T21:00:00Z,2026-12-14T15:00:00Z
trade,6.00,KXNFLGAME-26DEC21PHIDAL-PHI,yes,0.58,1.00,0.08,0.00,2.52,2.44,2026-12-21T21:30:00Z,2026-12-19T15:00:00Z
trade,50.00,KXNBAGAME-26DEC15ATLORL-ATL,yes,0.06,0.00,0.20,0.00,-3.00,-3.20,2026-12-15T03:00:00Z,2026-12-14T18:00:00Z
trade,10.00,KXFEDDECISION-26JAN-H25,no,0.83,1.00,0.08,0.00,1.70,1.62,2026-12-16T19:00:00Z,2026-12-15T15:00:00Z
`;
