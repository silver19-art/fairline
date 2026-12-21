import { Suspense } from "react";
import { MarketsHome } from "@/components/MarketsHome";

export default function Home() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-6 text-[14px] text-muted">Loading markets…</div>}>
      <MarketsHome />
    </Suspense>
  );
}
