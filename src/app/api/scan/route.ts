import { connection } from "next/server";
import { scanKalshi, scanPolymarket } from "@/lib/markets";

import { FIXTURE_SCAN } from "@/lib/fixtures";

export async function GET() {
  await connection();
  if (process.env.FAIRLINE_FIXTURES === "1") return Response.json({ rows: FIXTURE_SCAN, failed: [] });
  const [k, p] = await Promise.allSettled([scanKalshi(), scanPolymarket()]);
  return Response.json({
    rows: [...(k.status === "fulfilled" ? k.value : []), ...(p.status === "fulfilled" ? p.value : [])],
    failed: [k.status === "rejected" ? "Kalshi" : null, p.status === "rejected" ? "Polymarket" : null].filter(Boolean),
  });
}
