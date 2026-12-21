// Binary contract math. Prices and probabilities are 0–1 (a 62¢ contract = 0.62).

export type Side = "yes" | "no";

/** Edge in probability points: your fair chance minus the price you pay. */
export function edge(fair: number, price: number): number {
  return fair - price;
}

/** Expected profit per $1 staked, before fees. */
export function evPerDollar(fair: number, price: number): number {
  if (price <= 0 || price >= 1) return 0;
  return fair / price - 1;
}

/**
 * Kelly fraction of bankroll for a binary contract bought at `price`
 * that pays $1 with probability `fair`. Returns 0 when there is no edge.
 */
export function kelly(fair: number, price: number): number {
  if (price <= 0 || price >= 1 || fair <= 0) return 0;
  const f = (fair - price) / (1 - price);
  return Math.max(0, Math.min(1, f));
}

export type Sizing = {
  side: Side;
  price: number;
  fair: number;
  edge: number;
  ev: number;
  fullKelly: number;
  stake: number;
  contracts: number;
};

/**
 * Picks the side with positive edge (if any) given the YES fair probability,
 * the YES ask and the NO ask, and sizes it at `kellyMultiplier` × Kelly.
 */
export function size(
  fairYes: number,
  yesAsk: number,
  noAsk: number,
  bankroll: number,
  kellyMultiplier = 0.5,
): Sizing | null {
  const yesEdge = edge(fairYes, yesAsk);
  const noEdge = edge(1 - fairYes, noAsk);
  const best = yesEdge >= noEdge ? ("yes" as const) : ("no" as const);
  const price = best === "yes" ? yesAsk : noAsk;
  const fair = best === "yes" ? fairYes : 1 - fairYes;
  const e = edge(fair, price);
  if (!(price > 0 && price < 1) || e <= 0) return null;
  const fullKelly = kelly(fair, price);
  const stake = Math.max(0, bankroll * fullKelly * kellyMultiplier);
  return {
    side: best,
    price,
    fair,
    edge: e,
    ev: evPerDollar(fair, price),
    fullKelly,
    stake,
    contracts: Math.floor(stake / price),
  };
}

export const cents = (p: number) => `${Math.round(p * 100)}¢`;
export const pct = (p: number, digits = 0) => `${(p * 100).toFixed(digits)}%`;
export const usd = (n: number) =>
  `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
