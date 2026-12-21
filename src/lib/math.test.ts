import { describe, expect, it } from "vitest";
import { edge, evPerDollar, kelly, size } from "./odds";
import { buildReport, categoryFromTicker, parseCsv, parseKalshi, SAMPLE_KALSHI_CSV } from "./report";

describe("odds", () => {
  it("edge and EV", () => {
    expect(edge(0.6, 0.5)).toBeCloseTo(0.1);
    expect(evPerDollar(0.6, 0.5)).toBeCloseTo(0.2);
  });
  it("kelly for binary contracts", () => {
    expect(kelly(0.6, 0.5)).toBeCloseTo(0.2);
    expect(kelly(0.4, 0.5)).toBe(0);
  });
  it("size picks the side with edge", () => {
    const s = size(0.3, 0.45, 0.57, 1000, 0.5)!;
    expect(s.side).toBe("no");
    expect(s.fair).toBeCloseTo(0.7);
    expect(s.stake).toBeCloseTo(1000 * ((0.7 - 0.57) / 0.43) * 0.5);
    expect(size(0.5, 0.52, 0.5, 1000)).toBeNull();
  });
});

describe("csv + report", () => {
  it("parses quoted fields", () => {
    expect(parseCsv('a,"b,c","d ""e"""\n1,2,3')).toEqual([
      ["a", "b,c", 'd "e"'],
      ["1", "2", "3"],
    ]);
  });
  it("categorizes tickers", () => {
    expect(categoryFromTicker("KXNBAGAME-26DEC10LALBOS-LAL")).toBe("Basketball");
    expect(categoryFromTicker("KXFEDDECISION-26DEC-H0")).toBe("Economics");
    expect(categoryFromTicker("KXHIGHNY-26DEC08-B45")).toBe("Weather");
  });
  it("builds a report from the sample", () => {
    const { bets, skipped } = parseKalshi(SAMPLE_KALSHI_CSV);
    expect(bets).toHaveLength(15);
    expect(skipped).toBe(0);
    const r = buildReport(bets);
    expect(r.count).toBe(15);
    expect(r.pnl).toBeCloseTo(bets.reduce((s, b) => s + b.pnl, 0));
    expect(r.buckets[0].n).toBe(6);
    expect(r.leaks.some((l) => l.startsWith("Longshots"))).toBe(true);
  });
  it("rejects non-Kalshi files", () => {
    expect(() => parseKalshi("a,b\n1,2")).toThrow(/Kalshi/);
  });
});
