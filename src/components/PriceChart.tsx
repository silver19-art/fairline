"use client";

import { useEffect, useRef, useState } from "react";
import { NumberTicker } from "./NumberTicker";

type Point = { t: number; p: number };
const RANGES = [
  { id: "1d", label: "1D" },
  { id: "1w", label: "1W" },
  { id: "1m", label: "1M" },
] as const;
const WORD = { "1d": "today", "1w": "past week", "1m": "past month" } as const;

/** Robinhood-style price chart for one outcome, drawn with TradingView Lightweight Charts. */
export function PriceChart({ historyKey, name, current }: { historyKey: string | null; name: string; current: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<"1d" | "1w" | "1m">("1w");
  const [points, setPoints] = useState<Point[] | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!historyKey) return;
    let alive = true;
    fetch(`/api/history?key=${encodeURIComponent(historyKey)}&range=${range}`)
      .then((r) => r.json())
      .then((j) => alive && setPoints(j.points ?? []))
      .catch(() => alive && setPoints([]));
    return () => {
      alive = false;
    };
  }, [historyKey, range]);

  const first = points?.[0]?.p ?? current;
  const shown = hover ?? current;
  const change = shown - first;
  const up = change >= 0;

  useEffect(() => {
    const el = box.current;
    if (!el || !points || points.length < 2) return;
    let disposed = false;
    let cleanup = () => {};
    import("lightweight-charts").then(({ createChart, AreaSeries, CrosshairMode, LineStyle }) => {
      if (disposed) return;
      const color = up ? "#2be38b" : "#ff5470";
      const chart = createChart(el, {
        autoSize: true,
        layout: { background: { color: "transparent" }, textColor: "#9c97b8", fontFamily: "inherit", attributionLogo: false },
        grid: { vertLines: { visible: false }, horzLines: { visible: false } },
        rightPriceScale: { visible: false },
        leftPriceScale: { visible: false },
        timeScale: { visible: false, borderVisible: false },
        crosshair: {
          mode: CrosshairMode.Magnet,
          vertLine: { color: "#9c97b8", width: 1, style: LineStyle.Solid, labelVisible: false },
          horzLine: { visible: false, labelVisible: false },
        },
        handleScroll: false,
        handleScale: false,
      });
      const series = chart.addSeries(AreaSeries, {
        lineColor: color,
        lineWidth: 2,
        topColor: up ? "rgba(43,227,139,0.28)" : "rgba(255,84,112,0.28)",
        bottomColor: "rgba(13,11,26,0)",
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerRadius: 5,
        crosshairMarkerBorderColor: "#0d0b1a",
        crosshairMarkerBackgroundColor: color,
      });
      const seen = new Set<number>();
      const data = points
        .filter((x) => (seen.has(x.t) ? false : (seen.add(x.t), true)))
        .sort((a, b) => a.t - b.t)
        .map((x) => ({ time: x.t as never, value: x.p * 100 }));
      series.setData(data);
      chart.timeScale().fitContent();
      chart.subscribeCrosshairMove((param) => {
        const v = param.seriesData.get(series) as { value?: number } | undefined;
        setHover(v?.value !== undefined ? v.value / 100 : null);
      });
      cleanup = () => chart.remove();
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [points, up]);

  return (
    <div>
      <p className="text-[14px] font-semibold text-muted">{name}</p>
      <div className="flex items-end gap-3">
        <NumberTicker value={shown * 100} format={(n) => `${Math.round(n)}¢`} className="text-[44px] font-bold leading-none tabular-nums" />
        <span className={`mb-1.5 text-[15px] font-black ${up ? "text-yes" : "text-no"}`}>
          {up ? "▲" : "▼"} {Math.abs(Math.round(change * 100))}¢{" "}
          <span className="font-bold text-muted">{hover !== null ? "" : WORD[range]}</span>
        </span>
      </div>
      <div ref={box} className="mt-3 h-[260px] w-full" onMouseLeave={() => setHover(null)}>
        {points === null && historyKey && <div className="h-full animate-pulse rounded-2xl bg-card" />}
        {(points?.length ?? 0) < 2 && points !== null && (
          <div className="grid h-full place-items-center rounded-2xl border border-dashed border-edge text-[14px] text-muted">
            Not enough trading yet to chart.
          </div>
        )}
      </div>
      <div className="mt-2 flex gap-1" role="group" aria-label="Chart range">
        {RANGES.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-pressed={range === r.id}
            onClick={() => {
              setPoints(null);
              setRange(r.id);
            }}
            className={`rounded-full px-3.5 py-1 text-[13px] font-black ${range === r.id ? (up ? "bg-yes/15 text-yes" : "bg-no/15 text-no") : "text-muted hover:text-text"}`}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}
