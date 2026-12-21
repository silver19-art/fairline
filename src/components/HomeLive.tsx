"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { ScanRow } from "@/lib/markets";
import { PriceChart } from "./PriceChart";
import { Sparkline } from "./Sparkline";
import { Tape, type TapeItem } from "./Tape";

type BoardRow = ScanRow & { spark: number[] };

export function HomeLive({ children }: { children: React.ReactNode }) {
  const [board, setBoard] = useState<BoardRow[] | null>(null);
  const [tape, setTape] = useState<TapeItem[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    let alive = true;
    fetch("/api/board")
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        setBoard(j.board ?? []);
        setTape(j.tape ?? []);
      })
      .catch(() => alive && setBoard([]));
    return () => {
      alive = false;
    };
  }, []);

  const feature = board?.[0];

  return (
    <>
      <Tape items={tape} />
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-12 pt-10 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14 lg:pt-14">
        {children}
        <div className="rounded-3xl bg-card p-5 sm:p-6">
          {feature ? (
            <>
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[12px] font-black text-yes">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-yes opacity-60 motion-reduce:animate-none" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-yes" />
                  </span>
                  MOST TRADED RIGHT NOW
                </span>
                <span className="text-[12px] font-bold text-muted">{feature.platform === "kalshi" ? "Kalshi" : "Polymarket"}</span>
              </div>
              <h2 className="text-[20px] font-black leading-snug">{feature.title}</h2>
              <div className="mt-4">
                <PriceChart historyKey={feature.historyKey} name={feature.outcome || "Yes"} current={feature.price ?? 0.5} />
              </div>
              <Link
                href={`/check?url=${encodeURIComponent(feature.url)}`}
                className="mt-5 flex items-center justify-center rounded-2xl bg-yes py-3.5 text-[16px] font-black text-night transition-transform active:scale-[0.98]"
              >
                Set your line on this market
              </Link>
            </>
          ) : (
            <div className="space-y-3">
              <div className="h-5 w-40 animate-pulse rounded bg-raise" />
              <div className="h-7 w-3/4 animate-pulse rounded bg-raise" />
              <div className="h-14 w-32 animate-pulse rounded bg-raise" />
              <div className="h-[200px] animate-pulse rounded-2xl bg-raise" />
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="punch-i text-[2.4rem] uppercase">Live board</h2>
          <Link href="/scan" className="text-[14px] font-black text-yes hover:underline">
            See all markets
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(board ?? Array.from({ length: 6 }, () => null)).slice(1, 7).map((r, i) =>
            r ? (
              <motion.div
                key={r.url}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.35 }}
              >
                <Link
                  href={`/check?url=${encodeURIComponent(r.url)}`}
                  className="flex h-full flex-col justify-between rounded-2xl bg-card p-4 transition-colors hover:bg-raise"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-[15px] font-bold leading-snug">{r.title}</p>
                      {r.outcome && <p className="mt-0.5 truncate text-[13px] font-semibold text-muted">{r.outcome}</p>}
                    </div>
                    <span className="shrink-0 text-[11px] font-black text-muted">{r.platform === "kalshi" ? "KALSHI" : "POLY"}</span>
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div>
                      <span className="num block text-[32px] leading-none">{r.price !== null ? `${Math.round(r.price * 100)}¢` : "–"}</span>
                      {r.move !== null && Math.round(r.move * 100) !== 0 && (
                        <span className={`text-[13px] font-black ${r.move > 0 ? "text-yes" : "text-no"}`}>
                          {r.move > 0 ? "▲" : "▼"} {Math.abs(Math.round(r.move * 100))}¢ today
                        </span>
                      )}
                    </div>
                    <Sparkline points={r.spark} />
                  </div>
                </Link>
              </motion.div>
            ) : (
              <div key={i} className="h-[136px] animate-pulse rounded-2xl bg-card" />
            ),
          )}
        </div>
        {board && board.length === 0 && (
          <p className="mt-4 text-[15px] text-muted">The exchanges didn&apos;t respond. Refresh in a minute.</p>
        )}
      </section>
    </>
  );
}
