"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkline } from "./Sparkline";

/** Loads a 1-day sparkline only when the row scrolls into view. */
export function LazySpark({ historyKey, width = 96, height = 32 }: { historyKey: string | null; width?: number; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [points, setPoints] = useState<number[]>([]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !historyKey) return;
    let alive = true;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        fetch(`/api/history?key=${encodeURIComponent(historyKey)}&range=1d`)
          .then((r) => r.json())
          .then((j) => alive && setPoints((j.points ?? []).map((p: { p: number }) => p.p)))
          .catch(() => {});
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [historyKey]);

  return (
    <div ref={ref} style={{ width, height }}>
      <Sparkline points={points} width={width} height={height} />
    </div>
  );
}
